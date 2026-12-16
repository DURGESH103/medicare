from django.conf import settings
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied
from rest_framework.permissions import SAFE_METHODS
from rest_framework_simplejwt.authentication import JWTAuthentication

REFRESH_PATH = "/api/accounts/"
AUDIENCE_CLAIM = "for"


def require_trusted_origin(request):
    """
    CSRF protection for cookie sign-in. Browsers always state the origin of a
    request that changes data, and a page cannot fake it.
    """
    if request.method in SAFE_METHODS:
        return
    own_origin = f"{request.scheme}://{request.get_host()}"
    if request.headers.get("Origin") not in {own_origin, *settings.CSRF_TRUSTED_ORIGINS}:
        raise PermissionDenied("This request did not come from a trusted website.")


class CookieJWTAuthentication(JWTAuthentication):
    """Reads the access token from an HttpOnly cookie, out of reach of JavaScript."""

    cookie = settings.AUTH_COOKIE_ACCESS
    # The admin dashboard has sessions of its own. See adminapi/authentication.py.
    audience = None

    def authenticate(self, request):
        raw_token = request.COOKIES.get(self.cookie)
        if not raw_token:
            return None
        token = self.get_validated_token(raw_token)
        if token.get(AUDIENCE_CLAIM) != self.audience:
            raise AuthenticationFailed("Please sign in.")
        user = self.get_user(token)
        require_trusted_origin(request)
        return user, token


def set_auth_cookies(response, access, refresh):
    for name, value, path, lifetime in (
        (settings.AUTH_COOKIE_ACCESS, access, "/api/", settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"]),
        (settings.AUTH_COOKIE_REFRESH, refresh, REFRESH_PATH, settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"]),
    ):
        response.set_cookie(
            name,
            str(value),
            max_age=int(lifetime.total_seconds()),
            path=path,
            httponly=True,
            secure=settings.AUTH_COOKIE_SECURE,
            samesite="Lax",
        )
    return response


def clear_auth_cookies(response):
    response.delete_cookie(settings.AUTH_COOKIE_ACCESS, path="/api/", samesite="Lax")
    response.delete_cookie(settings.AUTH_COOKIE_REFRESH, path=REFRESH_PATH, samesite="Lax")
    return response
