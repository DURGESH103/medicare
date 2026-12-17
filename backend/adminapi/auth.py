from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.models import update_last_login
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import serializers, status
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken

from accounts.authentication import AUDIENCE_CLAIM, require_trusted_origin
from accounts.serializers import LoginSerializer
from accounts.views import PublicView
from core.throttling import SignInThrottle

from .authentication import (
    AUDIENCE,
    AdminRefreshToken,
    AdminTokenRefreshSerializer,
    clear_admin_cookies,
    set_admin_cookies,
)
from .base import AdminMixin
from .modules import access_from
from .serializers import check_new_password

User = get_user_model()


class MeSerializer(serializers.ModelSerializer):
    access = serializers.SerializerMethodField()
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "full_name", "email", "is_superuser", "access", "permissions"]

    def get_access(self, user) -> dict[str, str]:
        return access_from(user.get_all_permissions())

    def get_permissions(self, user) -> list[str]:
        """Only so the dashboard can hide buttons. Every request is checked again."""
        return sorted(user.get_all_permissions())


def signed_in(user):
    refresh = AdminRefreshToken.for_user(user)
    return set_admin_cookies(Response(MeSerializer(user).data), refresh.access_token, refresh)


class LoginView(PublicView):
    throttle_classes = [SignInThrottle]
    throttle_scope = "admin-login"

    @extend_schema(request=LoginSerializer, responses=MeSerializer)
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = authenticate(request, username=data["email"], password=data["password"])
        if user is None:
            return Response({"detail": "The email or password is incorrect."}, status.HTTP_401_UNAUTHORIZED)
        if not user.is_staff:
            return Response({"detail": "This account does not have admin access."}, status.HTTP_403_FORBIDDEN)
        update_last_login(None, user)
        return signed_in(user)


class LogoutView(PublicView):
    @extend_schema(request=None, responses={204: None})
    def post(self, request):
        require_trusted_origin(request)
        try:
            AdminRefreshToken(request.COOKIES.get(settings.ADMIN_COOKIE_REFRESH, "")).blacklist()
        except TokenError:
            pass  # already expired or signed out
        return clear_admin_cookies(Response(status=status.HTTP_204_NO_CONTENT))


class RefreshView(PublicView):
    throttle_scope = "token-refresh"

    @extend_schema(request=None, responses={204: None, 401: OpenApiResponse(description="Sign in again")})
    def post(self, request):
        require_trusted_origin(request)
        serializer = AdminTokenRefreshSerializer(
            data={"refresh": request.COOKIES.get(settings.ADMIN_COOKIE_REFRESH, "")}
        )
        try:
            serializer.is_valid(raise_exception=True)
            tokens = serializer.validated_data
            token = AccessToken(tokens["access"])
            if token.get(AUDIENCE_CLAIM) != AUDIENCE:
                raise TokenError("This token belongs to the shop")
            User.objects.get(pk=token[settings.SIMPLE_JWT.get("USER_ID_CLAIM", "user_id")], is_staff=True)
        except (TokenError, APIException, User.DoesNotExist):
            expired = Response({"detail": "Your session has ended. Please sign in again."}, status.HTTP_401_UNAUTHORIZED)
            return clear_admin_cookies(expired)
        return set_admin_cookies(Response(status=status.HTTP_204_NO_CONTENT), tokens["access"], tokens["refresh"])


class MeView(AdminMixin, APIView):
    needs = {"get": []}

    @extend_schema(responses=MeSerializer)
    def get(self, request):
        return Response(MeSerializer(request.user).data)


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(max_length=128, trim_whitespace=False)
    new_password = serializers.CharField(max_length=128, trim_whitespace=False)

    def validate(self, data):
        user = self.context["request"].user
        if not user.check_password(data["current_password"]):
            raise serializers.ValidationError({"current_password": "Your current password is incorrect."})
        check_new_password(data["new_password"], user, "new_password")
        return data


class ChangePasswordView(AdminMixin, APIView):
    """Signs the account out everywhere else."""

    needs = {"post": []}
    throttle_scope = "admin-login"

    @extend_schema(request=ChangePasswordSerializer, responses=MeSerializer)
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        self.log(request.user, "Changed their own password in the dashboard.")
        return signed_in(request.user)
