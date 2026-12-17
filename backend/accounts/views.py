import logging

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.models import update_last_login
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import transaction
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.parsers import JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from core.throttling import SignInThrottle

from .authentication import AUDIENCE_CLAIM, clear_auth_cookies, require_trusted_origin, set_auth_cookies
from .models import Address
from .serializers import (
    AddressSerializer,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetSerializer,
    ProfileSerializer,
    RegisterSerializer,
)

logger = logging.getLogger(__name__)
User = get_user_model()
MAX_ADDRESSES = 10


class PublicView(APIView):
    """Ignores any session, so an expired one can never block signing in."""

    authentication_classes = []
    permission_classes = [AllowAny]


def signed_in(user, http_status=status.HTTP_200_OK):
    """Sends the profile in the body and the tokens only in HttpOnly cookies."""
    refresh = RefreshToken.for_user(user)
    update_last_login(None, user)
    return set_auth_cookies(Response(ProfileSerializer(user).data, http_status), refresh.access_token, refresh)


class RegisterView(PublicView):
    throttle_scope = "register"

    @extend_schema(request=RegisterSerializer, responses={201: ProfileSerializer})
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return signed_in(serializer.save(), status.HTTP_201_CREATED)


class LoginView(PublicView):
    throttle_classes = [SignInThrottle]
    throttle_scope = "login"

    @extend_schema(request=LoginSerializer, responses=ProfileSerializer)
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            request, username=serializer.validated_data["email"], password=serializer.validated_data["password"]
        )
        if user is None:
            return Response({"detail": "The email or password is incorrect."}, status.HTTP_401_UNAUTHORIZED)
        return signed_in(user)


class LogoutView(PublicView):
    @extend_schema(request=None, responses={204: None})
    def post(self, request):
        require_trusted_origin(request)
        try:
            RefreshToken(request.COOKIES.get(settings.AUTH_COOKIE_REFRESH, "")).blacklist()
        except TokenError:
            pass  # already expired or signed out
        return clear_auth_cookies(Response(status=status.HTTP_204_NO_CONTENT))


class TokenRefreshView(PublicView):
    """Swaps the refresh cookie for new tokens. Each refresh token works once."""

    throttle_scope = "token-refresh"

    @extend_schema(request=None, responses={204: None, 401: OpenApiResponse(description="Sign in again")})
    def post(self, request):
        require_trusted_origin(request)
        serializer = TokenRefreshSerializer(data={"refresh": request.COOKIES.get(settings.AUTH_COOKIE_REFRESH, "")})
        try:
            serializer.is_valid(raise_exception=True)
            if AUDIENCE_CLAIM in AccessToken(serializer.validated_data["access"]):
                raise TokenError("This token belongs to the admin dashboard")
        except (TokenError, APIException, User.DoesNotExist):
            expired = Response({"detail": "Your session has ended. Please sign in again."}, status.HTTP_401_UNAUTHORIZED)
            return clear_auth_cookies(expired)
        tokens = serializer.validated_data
        return set_auth_cookies(Response(status=status.HTTP_204_NO_CONTENT), tokens["access"], tokens["refresh"])


class ProfileView(RetrieveUpdateAPIView):
    serializer_class = ProfileSerializer
    parser_classes = [JSONParser, MultiPartParser]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return self.request.user


class OwnAddresses:
    """Customers only ever see their own addresses; anyone else's is a 404."""

    serializer_class = AddressSerializer
    filter_backends = []
    pagination_class = None
    queryset = Address.objects.all()

    def get_queryset(self):
        return super().get_queryset().filter(user_id=self.request.user.pk)

    @transaction.atomic
    def save(self, serializer, **extra):
        """Keeps exactly one default, as long as there is an address."""
        others = User.objects.select_for_update().get(pk=self.request.user.pk).addresses
        if serializer.instance:
            others = others.exclude(pk=serializer.instance.pk)
        elif others.count() >= MAX_ADDRESSES:
            raise ValidationError(f"You can save up to {MAX_ADDRESSES} addresses. Remove one first.")
        default = serializer.validated_data.get("is_default") or not others.filter(is_default=True).exists()
        if default:
            others.update(is_default=False)
        serializer.save(is_default=default, **extra)


class AddressListView(OwnAddresses, ListCreateAPIView):
    def perform_create(self, serializer):
        self.save(serializer, user=self.request.user)


class AddressDetailView(OwnAddresses, RetrieveUpdateDestroyAPIView):
    http_method_names = ["get", "patch", "delete", "head", "options"]
    lookup_field = lookup_url_kwarg = "id"

    def perform_update(self, serializer):
        self.save(serializer)

    def perform_destroy(self, address):
        address.delete()
        if address.is_default and (newest := self.get_queryset().first()):
            newest.is_default = True
            newest.save(update_fields=["is_default"])


class PasswordResetView(PublicView):
    """Answers the same way whether or not the account exists."""

    throttle_scope = "password-reset"

    @extend_schema(request=PasswordResetSerializer, responses={204: None})
    def post(self, request):
        serializer = PasswordResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email=serializer.validated_data["email"].lower(), is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            # After the #, so the token never reaches server logs or other websites.
            link = f"{settings.FRONTEND_URL}/reset-password#uid={uid}&token={default_token_generator.make_token(user)}"
            try:
                send_mail(
                    "Reset your password",
                    f"Hello {user.full_name},\n\nUse this link to choose a new password. It works once, for one hour:\n\n"
                    f"{link}\n\nIf you did not ask for this, you can ignore this email.",
                    None,
                    [user.email],
                )
            except OSError:
                logger.exception("Could not send a password reset email")
        return Response(status=status.HTTP_204_NO_CONTENT)


class PasswordResetConfirmView(PublicView):
    throttle_scope = "password-reset-confirm"

    @extend_schema(request=PasswordResetConfirmSerializer, responses={204: None})
    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        user.set_password(serializer.validated_data["password"])
        user.save(update_fields=["password"])
        return clear_auth_cookies(Response(status=status.HTTP_204_NO_CONTENT))
