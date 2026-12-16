"""
The admin dashboard's session. It is separate from the shop's: other cookies,
other paths, and tokens marked as "admin". A shop token is refused here even
when it belongs to staff, and an admin token is refused by the shop.
"""
from django.conf import settings
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.authentication import AUDIENCE_CLAIM, CookieJWTAuthentication

AUDIENCE = "admin"
ACCESS_PATH = "/api/admin/"
REFRESH_PATH = "/api/admin/auth/"


class AdminRefreshToken(RefreshToken):
    lifetime = settings.ADMIN_SESSION_LIFETIME

    @classmethod
    def for_user(cls, user):
        token = super().for_user(user)
        token[AUDIENCE_CLAIM] = AUDIENCE
        return token


class AdminTokenRefreshSerializer(TokenRefreshSerializer):
    token_class = AdminRefreshToken


class AdminJWTAuthentication(CookieJWTAuthentication):
    cookie = settings.ADMIN_COOKIE_ACCESS
    audience = AUDIENCE


def set_admin_cookies(response, access, refresh):
    for name, value, path, lifetime in (
        (settings.ADMIN_COOKIE_ACCESS, access, ACCESS_PATH, settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"]),
        (settings.ADMIN_COOKIE_REFRESH, refresh, REFRESH_PATH, settings.ADMIN_SESSION_LIFETIME),
    ):
        response.set_cookie(
            name,
            str(value),
            max_age=int(lifetime.total_seconds()),
            path=path,
            httponly=True,
            secure=settings.AUTH_COOKIE_SECURE,
            samesite="Strict",
        )
    return response


def clear_admin_cookies(response):
    response.delete_cookie(settings.ADMIN_COOKIE_ACCESS, path=ACCESS_PATH, samesite="Strict")
    response.delete_cookie(settings.ADMIN_COOKIE_REFRESH, path=REFRESH_PATH, samesite="Strict")
    return response
