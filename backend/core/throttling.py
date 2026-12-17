from django.utils.crypto import salted_hmac
from rest_framework.throttling import ScopedRateThrottle, SimpleRateThrottle


class AccountThrottle(SimpleRateThrottle):
    """
    Counts sign-in attempts on one account from everywhere. The limit by address
    is not enough alone: an attacker can use many addresses. Short, so that nobody
    can keep the owner out for long.
    """

    scope = "account"
    rate = "30 in 10 minutes"

    def parse_rate(self, rate):
        return 30, 10 * 60

    def get_cache_key(self, request, view):
        email = request.data.get("email") if isinstance(request.data, dict) else None
        if not isinstance(email, str) or not email.strip():
            return None
        # The dashboard and the shop are counted separately.
        account = salted_hmac("sign-in", email.strip().lower()).hexdigest()
        return self.cache_format % {"scope": view.throttle_scope, "ident": account}


class SignInThrottle(ScopedRateThrottle):
    """The view's own limit by address, then the limit by account."""

    def allow_request(self, request, view):
        if not super().allow_request(request, view):
            return False
        self.account = AccountThrottle()
        return self.account.allow_request(request, view)

    def wait(self):
        account = getattr(self, "account", None)
        return account.wait() if account else super().wait()
