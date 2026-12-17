import re
from datetime import timedelta
from unittest.mock import patch

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core import mail
from rest_framework.settings import api_settings
from rest_framework_simplejwt.tokens import AccessToken

from .base import PASSWORD, ApiTest, png

User = get_user_model()
DETAILS = {"full_name": "Asha Rao", "email": "Asha@Example.com", "password": PASSWORD}


class RegistrationTests(ApiTest):
    def test_registers_and_signs_in(self):
        response = self.post("accounts/register/", DETAILS)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["email"], "asha@example.com")
        self.assertNotIn("password", response.json())
        user = User.objects.get()
        self.assertNotIn(PASSWORD, user.password)
        self.assertTrue(user.check_password(PASSWORD))
        self.assertFalse(user.is_staff)
        self.assertEqual(self.client.get("/api/accounts/profile/").status_code, 200)

    def test_rejects_duplicate_email_in_any_case(self):
        self.make_user()
        response = self.post("accounts/register/", DETAILS)
        self.assertEqual(response.status_code, 400)
        self.assertIn("already exists", response.json()["detail"])

    def test_rejects_bad_input(self):
        for change in ({"email": "nope"}, {"password": "12345678"}, {"password": "short"}, {"full_name": ""}):
            response = self.post("accounts/register/", {**DETAILS, **change})
            self.assertEqual(response.status_code, 400, change)
            self.assertIsInstance(response.json()["detail"], str)

    def test_cannot_register_as_staff(self):
        self.post("accounts/register/", {**DETAILS, "is_staff": True, "is_superuser": True})
        user = User.objects.get()
        self.assertFalse(user.is_staff or user.is_superuser)


class LoginTests(ApiTest):
    def setUp(self):
        super().setUp()
        self.user = self.make_user()

    def login(self, **change):
        return self.post("accounts/login/", {"email": "ASHA@example.com", "password": PASSWORD, **change})

    def test_tokens_are_only_in_protected_cookies(self):
        response = self.login()
        self.assertEqual(response.status_code, 200)
        for name in (settings.AUTH_COOKIE_ACCESS, settings.AUTH_COOKIE_REFRESH):
            cookie = response.cookies[name]
            self.assertTrue(cookie["httponly"])
            self.assertEqual(cookie["samesite"], "Lax")
            self.assertNotIn(cookie.value, response.content.decode())

    def test_wrong_details_give_the_same_answer(self):
        wrong, unknown = self.login(password="wrong"), self.login(email="nobody@example.com")
        self.assertEqual((wrong.status_code, unknown.status_code), (401, 401))
        self.assertEqual(wrong.json(), unknown.json())

    def test_blocked_account_cannot_sign_in_or_continue(self):
        browser = self.browser(self.user)
        User.objects.update(is_active=False)
        self.assertEqual(browser.get("/api/accounts/profile/").status_code, 401)
        self.assertEqual(self.login().status_code, 401)

    def test_sign_in_attempts_are_limited(self):
        statuses = [self.login(password="wrong").status_code for _ in range(11)]
        self.assertEqual(statuses[-2:], [401, 429])

    def test_spoofed_address_does_not_avoid_the_limit(self):
        for number in range(11):
            response = self.client.post(
                "/api/accounts/login/", {"email": "a@b.co", "password": "x"}, format="json",
                HTTP_X_FORWARDED_FOR=f"10.0.0.{number}",
            )
        self.assertEqual(response.status_code, 429)

    def test_many_addresses_do_not_avoid_the_limit(self):
        """As on Render: the visitor is the fourth address from the end."""

        def attempt(number, email="asha@example.com", path="accounts/login/", proxies="10.0.0.1, 10.0.0.2, 10.0.0.3"):
            return self.client.post(
                f"/api/{path}", {"email": email, "password": "wrong"}, format="json",
                HTTP_X_FORWARDED_FOR=f"203.0.113.{number}, {proxies}",
            )  # fmt: skip

        with patch.object(api_settings, "NUM_PROXIES", 4):
            self.assertEqual([attempt(1, f"{n}@b.co").status_code for n in range(11)][-2:], [401, 429])
            self.assertEqual(attempt(2, "x@b.co").status_code, 401)  # another visitor
            codes = [attempt(n, email) for n, email in enumerate(["asha@example.com", "ASHA@example.com "] * 16, 10)]
            self.assertEqual([codes[29].status_code, codes[30].status_code], [401, 429])
            self.assertGreater(int(codes[30]["Retry-After"]), 60)
            self.assertEqual(attempt(99, "someone@else.co").status_code, 401)
            self.assertEqual(attempt(99, path="admin/auth/login/").status_code, 401)

    def test_expired_session_does_not_block_public_pages_or_login(self):
        self.client.cookies[settings.AUTH_COOKIE_ACCESS] = "broken"
        self.assertEqual(self.client.get("/api/products/").status_code, 200)
        self.assertEqual(self.login().status_code, 200)


class SessionTests(ApiTest):
    def setUp(self):
        super().setUp()
        self.user = self.make_user()
        self.client = self.browser(self.user)

    def refresh(self):
        return self.post("accounts/token/refresh/").status_code

    def test_private_endpoints_need_sign_in(self):
        for path in ("accounts/profile/", "cart/", "wishlist/", "orders/", "prescriptions/"):
            self.assertEqual(self.browser().get(f"/api/{path}").status_code, 401, path)

    def test_refresh_tokens_work_once(self):
        old = self.client.cookies[settings.AUTH_COOKIE_REFRESH].value
        self.assertEqual(self.refresh(), 204)
        self.assertEqual(self.client.get("/api/accounts/profile/").status_code, 200)
        self.client.cookies[settings.AUTH_COOKIE_REFRESH] = old
        self.assertEqual(self.refresh(), 401)

    def test_expired_access_token_is_refused(self):
        token = AccessToken.for_user(self.user)
        token.set_exp(lifetime=-timedelta(minutes=1))
        self.client.cookies[settings.AUTH_COOKIE_ACCESS] = str(token)
        self.assertEqual(self.client.get("/api/accounts/profile/").status_code, 401)

    def test_logout_ends_the_session(self):
        refresh = self.client.cookies[settings.AUTH_COOKIE_REFRESH].value
        self.assertEqual(self.post("accounts/logout/").status_code, 204)
        self.client.cookies[settings.AUTH_COOKIE_REFRESH] = refresh
        self.assertEqual(self.refresh(), 401)

    def test_other_websites_cannot_make_changes(self):
        for origin in ("https://evil.example", "null"):
            response = self.client.patch(
                "/api/accounts/profile/", {"full_name": "X"}, format="json", HTTP_ORIGIN=origin
            )
            self.assertEqual(response.status_code, 403)
        self.client.credentials(HTTP_ORIGIN="")
        self.assertEqual(self.post("accounts/logout/", HTTP_ORIGIN="https://evil.example").status_code, 403)

    def test_cors_lists_only_the_frontend(self):
        self.assertTrue(self.client.get("/api/products/").has_header("Access-Control-Allow-Origin"))
        other = self.client.get("/api/products/", HTTP_ORIGIN="https://evil.example")
        self.assertFalse(other.has_header("Access-Control-Allow-Origin"))


class ProfileTests(ApiTest):
    def setUp(self):
        super().setUp()
        self.client = self.browser(self.make_user())

    def patch(self, data, format="json"):
        return self.client.patch("/api/accounts/profile/", data, format=format)

    def test_updates_allowed_fields_only(self):
        response = self.patch({"full_name": "Asha R", "phone": "9876543210", "email": "new@example.com", "is_staff": True})
        self.assertEqual(response.status_code, 200)
        user = User.objects.get()
        self.assertEqual((user.full_name, user.phone), ("Asha R", "9876543210"))
        self.assertEqual((user.email, user.is_staff), ("asha@example.com", False))

    def test_validates_phone_and_image(self):
        self.assertEqual(self.patch({"phone": "123"}).status_code, 400)
        self.assertEqual(self.patch({"profile_image": png()}, "multipart").status_code, 200)
        fake = png("fake.png")
        fake.file.write(b"<script>")
        fake.file.seek(0)
        self.assertEqual(self.patch({"profile_image": fake}, "multipart").status_code, 400)


class PasswordResetTests(ApiTest):
    def setUp(self):
        super().setUp()
        self.user = self.make_user()

    def ask(self, email="asha@example.com"):
        return self.post("accounts/password-reset/", {"email": email})

    def test_full_reset(self):
        signed_in = self.browser(self.user)
        self.assertEqual(self.ask().status_code, 204)
        uid, token = re.search(r"#uid=(\w+)&token=(\S+)", mail.outbox[0].body).groups()
        data = {"uid": uid, "token": token, "password": "a-brand-new-phrase"}
        self.assertEqual(self.post("accounts/password-reset/confirm/", {**data, "password": "123"}).status_code, 400)
        self.assertEqual(self.post("accounts/password-reset/confirm/", data).status_code, 204)
        self.assertEqual(self.post("accounts/password-reset/confirm/", data).status_code, 400)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("a-brand-new-phrase"))
        # Every existing session ends, including through a refresh.
        self.assertEqual(signed_in.get("/api/accounts/profile/").status_code, 401)
        self.post("accounts/token/refresh/", client=signed_in)
        self.assertEqual(signed_in.get("/api/accounts/profile/").status_code, 401)

    def test_does_not_reveal_accounts(self):
        self.assertEqual(self.ask("nobody@example.com").status_code, 204)
        self.assertEqual(mail.outbox, [])
        with patch("accounts.views.send_mail", side_effect=OSError), self.assertLogs("accounts.views"):
            self.assertEqual(self.ask().status_code, 204)
