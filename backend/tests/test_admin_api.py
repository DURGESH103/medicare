"""Who may do what in the admin dashboard, and that its actions really work."""
import json
from datetime import timedelta
from decimal import Decimal
from io import StringIO

from django.contrib.admin.models import LogEntry
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.core.cache import cache
from django.core.management import call_command
from django.urls import get_resolver
from django.utils import timezone
from rest_framework.test import APIClient

from adminapi.modules import MODULES, permissions_for
from orders.models import Order, OrderStatusChange
from pharmacy.models import Article, ContactMessage, NewsletterSubscriber
from reviews.models import Review

from .base import ADDRESS, ORIGIN, PASSWORD, ApiTest, pdf, png

User = get_user_model()
LISTS = {
    "orders": "orders", "payments": "payments", "products": "products", "customers": "customers",
    "prescriptions": "prescriptions", "reviews": "reviews", "articles": "articles", "messages": "messages",
    "subscribers": "subscribers", "settings": "settings",
}


class AdminApiTest(ApiTest):
    def setUp(self):
        super().setUp()
        self.customer = self.make_user()
        self.shopper = self.browser(self.customer)

    def login(self, email, password=PASSWORD, client=None):
        client = client or APIClient(HTTP_ORIGIN=ORIGIN)
        response = client.post("/api/admin/auth/login/", {"email": email, "password": password}, format="json")
        cache.clear()
        return client, response

    def staff(self, role=None, email="staff@example.com", access=None, **extra):
        user = self.make_user(email, **{"is_staff": True, "full_name": "Sam Staff", **extra})
        if role:
            user.groups.add(Group.objects.get(name=role))
        if access:
            user.user_permissions.add(*permissions_for(access))
        client, response = self.login(email)
        self.assertEqual(response.status_code, 200, response.content)
        client.user = user
        return client

    def superuser(self):
        return self.staff(email="root@example.com", is_superuser=True)

    def get(self, client, path):
        return client.get(f"/api/admin/{path}")

    def send(self, client, path, data=None, method="post"):
        return getattr(client, method)(f"/api/admin/{path}", data or {}, format="json")

    def order(self, product=None, quantity=2, client=None):
        product = product or self.make_product()
        self.add(product, quantity, client or self.shopper)
        response = self.checkout(client or self.shopper)
        self.assertEqual(response.status_code, 201, response.content)
        return Order.objects.get(pk=response.json()["id"])


class AdminSignInTests(AdminApiTest):
    def test_customer_cannot_sign_in(self):
        client, response = self.login(self.customer.email)
        self.assertEqual(response.status_code, 403)
        self.assertFalse(response.cookies)
        self.assertEqual(self.login(self.customer.email, "wrong")[1].status_code, 401)

    def test_customer_is_refused_by_every_admin_endpoint(self):
        """Walks the real URL list, so a new endpoint is covered as soon as it exists."""
        patterns = [p for p in get_resolver().url_patterns if str(p.pattern) == "api/"][0].url_patterns
        admin = [p for p in patterns if str(p.pattern) == "admin/"][0]
        paths = []

        def walk(items, prefix):
            for item in items:
                text = prefix + str(item.pattern).replace("^", "").replace("\\Z", "").replace("$", "")
                walk(item.url_patterns, text) if hasattr(item, "url_patterns") else paths.append(text)

        walk(admin.url_patterns, "/api/admin/")
        open_paths = {f"/api/admin/auth/{name}/" for name in ("login", "logout", "refresh")}
        checked = 0
        for path in set(paths) - open_paths:
            url = path.replace("(?P<pk>[0-9]{1,18})", "1").replace("(?P<image_id>[0-9]+)", "1")
            self.assertNotIn("(", url)
            for method in ("get", "post", "patch", "delete"):
                for client in (self.shopper, self.client):
                    status = getattr(client, method)(url, {}, format="json").status_code
                    self.assertIn(status, (401, 405), f"{method} {url}")
                    checked += 1
        self.assertGreater(checked, 150)

    def test_staff_shop_session_does_not_open_the_dashboard(self):
        admin = self.staff("Store manager")
        shop = self.browser(admin.user)
        self.assertEqual(self.get(shop, "orders/").status_code, 401)
        # Copying the shop's token into the admin cookie does not help, nor the other way round.
        shop.cookies["medicare_admin_access"] = shop.cookies["medicare_access"].value
        self.assertEqual(self.get(shop, "orders/").status_code, 401)
        admin.cookies["medicare_access"] = admin.cookies["medicare_admin_access"].value
        self.assertEqual(admin.get("/api/orders/").status_code, 401)
        shop.cookies["medicare_admin_refresh"] = shop.cookies["medicare_refresh"].value
        self.assertEqual(self.send(shop, "auth/refresh/").status_code, 401)
        admin.cookies["medicare_refresh"] = admin.cookies["medicare_admin_refresh"].value
        self.assertEqual(self.post("accounts/token/refresh/", client=admin).status_code, 401)

    def test_session_cookies_renewal_and_sign_out(self):
        client = self.staff("Store manager")
        for name in ("medicare_admin_access", "medicare_admin_refresh"):
            cookie = client.cookies[name]
            self.assertTrue(cookie["httponly"])
            self.assertEqual(cookie["samesite"], "Strict")
            self.assertTrue(cookie["path"].startswith("/api/admin/"))
        self.assertLessEqual(client.cookies["medicare_admin_refresh"]["max-age"], 36000)
        self.assertEqual(self.send(client, "auth/refresh/").status_code, 204)
        self.assertEqual(self.get(client, "auth/me/").json()["access"]["orders"], "manage")
        old = client.cookies["medicare_admin_refresh"].value
        self.assertEqual(self.send(client, "auth/logout/").status_code, 204)
        client.cookies["medicare_admin_refresh"] = old
        self.assertEqual(self.send(client, "auth/refresh/").status_code, 401)

    def test_losing_staff_status_takes_effect_at_once(self):
        client = self.staff("Store manager")
        User.objects.filter(pk=client.user.pk).update(is_staff=False)
        self.assertEqual(self.get(client, "orders/").status_code, 403)
        self.assertEqual(self.send(client, "auth/refresh/").status_code, 401)

    def test_other_websites_cannot_use_the_session(self):
        client = self.staff("Store manager")
        order = self.order()
        client.credentials(HTTP_ORIGIN="https://evil.example")
        self.assertEqual(self.send(client, f"orders/{order.pk}/status/", {"status": "confirmed"}).status_code, 403)

    def test_sign_in_is_rate_limited(self):
        client = APIClient(HTTP_ORIGIN=ORIGIN)
        data = {"email": "x@example.com", "password": "x"}
        codes = [client.post("/api/admin/auth/login/", data, format="json").status_code for _ in range(11)]
        self.assertEqual((codes[0], codes[-1]), (401, 429))

    def test_staff_change_their_own_password(self):
        client = self.staff("Pharmacist")
        other, _ = self.login("staff@example.com")
        new = "quiet-lantern-river-7"
        data = {"current_password": "wrong", "new_password": new}
        self.assertEqual(self.send(client, "auth/password/", data).status_code, 400)
        weak = self.send(client, "auth/password/", {"current_password": PASSWORD, "new_password": "password"})
        self.assertIn("new_password", weak.json()["errors"])
        self.assertEqual(self.send(client, "auth/password/", {**data, "current_password": PASSWORD}).status_code, 200)
        self.assertEqual(self.get(client, "auth/me/").status_code, 200)
        self.assertEqual(self.get(other, "auth/me/").status_code, 401)


class CustomerCannotEscalateTests(AdminApiTest):
    def test_registration_never_creates_staff(self):
        data = {
            "full_name": "Eve", "email": "eve@example.com", "password": PASSWORD, "is_staff": True,
            "is_superuser": True, "is_active": True, "groups": [1], "role": "admin",
        }
        self.assertEqual(self.post("accounts/register/", data).status_code, 201)
        eve = User.objects.get(email="eve@example.com")
        self.assertEqual((eve.is_staff, eve.is_superuser, eve.groups.count()), (False, False, 0))
        self.assertEqual(self.login("eve@example.com")[1].status_code, 403)

    def test_profile_cannot_change_role_or_email(self):
        data = {"is_staff": True, "is_superuser": True, "email": "new@example.com", "full_name": "Asha R"}
        self.assertEqual(self.shopper.patch("/api/accounts/profile/", data, format="json").status_code, 200)
        self.customer.refresh_from_db()
        self.assertEqual((self.customer.is_staff, self.customer.is_superuser), (False, False))
        self.assertEqual((self.customer.email, self.customer.full_name), ("asha@example.com", "Asha R"))

    def test_customer_cannot_touch_prices_stock_payments_or_approvals(self):
        product = self.make_product(price="200.00", stock_quantity=9)
        medicine = self.make_product("Amoxicillin", requires_prescription=True)
        prescription = self.make_prescription(self.customer, medicine, status="pending")
        order = self.order(product, 1)
        attempts = [
            ("patch", f"/api/products/{product.pk}/", {"price": 1}),
            ("patch", f"/api/orders/{order.pk}/", {"payment_status": "paid"}),
            ("patch", f"/api/prescriptions/{prescription.pk}/", {"status": "approved"}),
            ("patch", f"/api/admin/products/{product.pk}/", {"price": 1}),
            ("post", f"/api/admin/products/{product.pk}/stock/", {"change": 100}),
            ("post", f"/api/admin/payments/{order.pk}/mark-paid/", {}),
            ("post", f"/api/admin/prescriptions/{prescription.pk}/review/", {"status": "approved"}),
        ]
        for method, url, data in attempts:
            response = getattr(self.shopper, method)(url, data, format="json")
            self.assertIn(response.status_code, (401, 403, 405), url)
        for row in (product, order, prescription):
            row.refresh_from_db()
        self.assertEqual((product.price, product.stock_quantity), (Decimal("200.00"), 8))
        self.assertEqual((order.payment_status, prescription.status), ("pending", "pending"))


class AssignedModulesTests(AdminApiTest):
    def test_each_module_opens_only_its_own_pages(self):
        for number, module in enumerate(LISTS):
            client = self.staff(email=f"m{number}@example.com", access={module: "view"})
            for name, path in LISTS.items():
                expected = 200 if name == module else 403
                self.assertEqual(self.get(client, f"{path}/").status_code, expected, f"{module} -> {path}")
            for path in ("staff/", "roles/", "modules/"):
                self.assertEqual(self.get(client, path).status_code, 403)
            # Seeing products includes their stock, so it opens the inventory page as well.
            also = {"inventory": "view"} if module == "products" else {}
            self.assertEqual(self.get(client, "auth/me/").json()["access"], {module: "view", **also})

    def test_view_access_cannot_change_anything(self):
        client = self.staff(access={key: "view" for key in MODULES})
        product, order = self.make_product("Zinc"), self.order()
        row = f"{product.pk}/"
        for method, path in [
            ("patch", f"products/{row}"), ("delete", f"products/{row}"), ("post", "products/"),
            ("post", f"products/{row}stock/"), ("post", f"products/{row}images/"), ("post", f"orders/{order.pk}/status/"),
            ("post", f"payments/{order.pk}/mark-paid/"), ("post", f"payments/{order.pk}/refund/"),
            ("patch", f"customers/{self.customer.pk}/"), ("post", "prescriptions/1/review/"), ("patch", "settings/"),
            ("post", "articles/"), ("delete", "reviews/1/"), ("patch", "messages/1/"), ("delete", "subscribers/1/"),
        ]:
            self.assertEqual(self.send(client, path, method=method).status_code, 403, f"{method} {path}")

    def test_staff_without_modules_see_an_empty_dashboard(self):
        client = self.staff()
        self.assertEqual(self.get(client, "dashboard/").json(), {})
        for path in LISTS.values():
            self.assertEqual(self.get(client, f"{path}/").status_code, 403)

    def test_only_pharmacists_verify_prescriptions(self):
        medicine = self.make_product("Amoxicillin", requires_prescription=True)
        prescription = self.make_prescription(self.customer, medicine, status="pending")
        base = f"prescriptions/{prescription.pk}/"
        manager = self.staff("Store manager", "manager@example.com")
        for path in (base, f"{base}file/"):
            self.assertEqual(self.get(manager, path).status_code, 403)
        approve = {"status": "approved", "product": medicine.pk, "approved_quantity": 2,
                   "valid_until": str(timezone.localdate() + timedelta(days=9))}
        self.assertEqual(self.send(manager, f"{base}review/", approve).status_code, 403)
        prescription.refresh_from_db()
        self.assertEqual(prescription.status, "pending")

        pharmacist = self.staff("Pharmacist", "pharmacist@example.com")
        file = self.get(pharmacist, f"{base}file/")
        self.assertEqual(b"".join(file.streaming_content), b"%PDF-1.4 test")
        self.assertEqual(self.send(pharmacist, f"{base}review/", {"status": "rejected"}).status_code, 400)
        rejected = {"status": "rejected", "reviewer_note": "The date is missing"}
        self.assertEqual(self.send(pharmacist, f"{base}review/", rejected).status_code, 200)
        self.assertEqual(self.add(medicine, client=self.shopper).status_code, 400)
        response = self.send(pharmacist, f"{base}review/", {**approve, "reviewer_note": ""})
        self.assertEqual(response.status_code, 200, response.content)
        history = response.json()["history"]
        self.assertEqual([item["status"] for item in history], ["rejected", "approved"])
        self.assertEqual((history[0]["note"], history[0]["changed_by"]), ("The date is missing", "Sam Staff"))
        self.assertEqual(self.add(medicine, 2, self.shopper).status_code, 200)

    def test_used_approval_cannot_move_to_another_medicine(self):
        first = self.make_product("Amoxicillin", requires_prescription=True)
        second = self.make_product("Atorvastatin", requires_prescription=True)
        prescription = self.make_prescription(self.customer, first)
        self.order(first, 1)
        data = {"status": "approved", "product": second.pk, "approved_quantity": 2, "valid_until": "2099-01-01"}
        response = self.send(self.staff("Pharmacist"), f"prescriptions/{prescription.pk}/review/", data)
        self.assertEqual(response.status_code, 400)


class StaffAccountTests(AdminApiTest):
    def test_superuser_opens_every_module(self):
        client = self.superuser()
        for path in [*LISTS.values(), "categories", "staff", "roles", "modules", "dashboard"]:
            self.assertEqual(self.get(client, f"{path}/").status_code, 200, path)
        self.assertEqual(self.get(client, "auth/me/").json()["access"], {key: "manage" for key in MODULES})

    def test_superuser_creates_and_changes_staff(self):
        client = self.superuser()
        role = Group.objects.get(name="Pharmacist")
        data = {"full_name": "Pia", "email": "Pia@Example.com", "password": PASSWORD, "roles": [role.pk],
                "extra_access": {"articles": "manage"}}
        for change in ({"password": "123"}, {"email": self.customer.email}, {"extra_access": {"everything": "manage"}}):
            self.assertEqual(self.send(client, "staff/", {**data, **change}).status_code, 400, change)
        response = self.send(client, "staff/", data)
        self.assertEqual(response.status_code, 201, response.content)
        self.assertNotIn("password", response.content.decode())
        pia = User.objects.get(email="pia@example.com")
        self.assertTrue(pia.is_staff)
        self.assertFalse(pia.is_superuser)
        browser, me = self.login("pia@example.com")
        self.assertEqual(me.json()["access"]["articles"], "manage")
        self.assertEqual(me.json()["access"]["prescriptions"], "manage")
        self.assertEqual(self.get(browser, "subscribers/").status_code, 403)
        change = {"roles": [], "extra_access": {"subscribers": "view"}}
        self.assertEqual(self.send(client, f"staff/{pia.pk}/", change, "patch").json()["access"], {"subscribers": "view"})
        self.assertEqual(self.get(browser, "subscribers/").status_code, 200)
        self.assertEqual(self.get(browser, "prescriptions/").status_code, 403)
        self.send(client, f"staff/{pia.pk}/", {"is_active": False}, "patch")
        self.assertEqual(self.get(browser, "auth/me/").status_code, 401)

    def test_staff_cannot_manage_staff_or_themselves(self):
        client = self.staff(access={key: "manage" for key in MODULES})
        own = f"staff/{client.user.pk}/"
        for method, path, data in [
            ("get", "staff/", {}), ("post", "staff/", {"is_superuser": True}), ("patch", own, {"is_superuser": True}),
            ("get", "roles/", {}),
        ]:
            self.assertEqual(self.send(client, path, data, method).status_code, 403)
        # Staff accounts cannot be reached through the customer pages either.
        root = self.make_user("boss@example.com", is_staff=True, is_superuser=True)
        for pk in (client.user.pk, root.pk):
            self.assertEqual(self.send(client, f"customers/{pk}/", {"is_active": False}, "patch").status_code, 404)

    def test_superuser_cannot_lock_themselves_out(self):
        client = self.superuser()
        for change in ({"is_active": False}, {"is_superuser": False}):
            self.assertEqual(self.send(client, f"staff/{client.user.pk}/", change, "patch").status_code, 400)

    def test_django_admin_does_not_let_staff_edit_accounts_or_groups(self):
        user = self.make_user("sly@example.com", is_staff=True)
        user.user_permissions.set(Permission.objects.filter(content_type__app_label__in=["accounts", "auth"]))
        self.client.force_login(user)
        for path in (f"accounts/user/{user.pk}", "auth/group/1"):
            self.assertIn(self.client.post(f"/admin/{path}/change/", {"is_superuser": "on"}).status_code, (302, 403))
        self.assertEqual(self.client.get("/admin/accounts/user/add/").status_code, 403)
        user.refresh_from_db()
        self.assertFalse(user.is_superuser)


class OrderAndPaymentTests(AdminApiTest):
    def test_order_moves_forward_and_customer_can_track_it(self):
        manager, order = self.staff("Store manager"), self.order()
        url = f"orders/{order.pk}/"
        self.assertEqual(self.get(manager, url).json()["next_statuses"][0], "confirmed")
        for status in ("confirmed", "packed", "shipped"):
            response = self.send(manager, f"{url}status/", {"status": status, "note": "With courier" if status == "shipped" else ""})
            self.assertEqual(response.json()["order_status"], status)
        for status in ("confirmed", "cancelled", "shipped", "nonsense"):
            self.assertEqual(self.send(manager, f"{url}status/", {"status": status}).status_code, 400, status)
        self.send(manager, f"{url}status/", {"status": "delivered"})
        seen = self.shopper.get(f"/api/orders/{order.pk}/").json()
        self.assertEqual([step["status"] for step in seen["history"]], ["pending", "confirmed", "packed", "shipped", "delivered"])
        self.assertEqual(seen["history"][3]["note"], "With courier")
        self.assertNotIn("Sam Staff", json.dumps(seen))
        self.assertEqual(OrderStatusChange.objects.filter(changed_by=manager.user).count(), 4)

    def test_staff_cancel_returns_stock_once(self):
        product = self.make_product(stock_quantity=10)
        order, manager = self.order(product, 3), self.staff("Store manager")
        product.refresh_from_db()
        self.assertEqual(product.stock_quantity, 7)
        codes = [self.send(manager, f"orders/{order.pk}/status/", {"status": "cancelled"}).status_code for _ in range(2)]
        product.refresh_from_db()
        self.assertEqual((codes, product.stock_quantity), ([200, 400], 10))

    def test_payment_and_refunds(self):
        order, manager = self.order(), self.staff("Store manager")
        url = f"payments/{order.pk}/"
        total = float(order.total_amount)
        refund = {"amount": 100, "reason": "Damaged"}
        self.assertEqual(self.send(manager, f"{url}refund/", refund).status_code, 400)
        paid = self.send(manager, f"{url}mark-paid/", {"reference": "R-1"})
        self.assertEqual((paid.json()["payment_status"], paid.json()["refundable"]), ("paid", total))
        self.assertEqual(self.send(manager, f"{url}mark-paid/").status_code, 400)
        self.assertEqual(self.get(manager, "dashboard/").json()["revenue"], total)
        for amount in (0, -5, total + 1):
            self.assertEqual(self.send(manager, f"{url}refund/", {**refund, "amount": amount}).status_code, 400)
        self.assertEqual(self.send(manager, f"{url}refund/", refund).json()["refundable"], total - 100)
        self.assertEqual(self.get(manager, "dashboard/").json()["revenue"], total - 100)
        last = self.send(manager, f"{url}refund/", {**refund, "amount": total - 100})
        self.assertEqual((last.json()["payment_status"], len(last.json()["refunds"])), ("refunded", 2))
        self.assertEqual(self.get(manager, "dashboard/").json()["revenue"], 0)

    def test_refunding_needs_its_own_permission(self):
        client = self.staff(access={"payments": "manage"})
        client.user.user_permissions.remove(Permission.objects.get(codename="refund_payment"))
        order = self.order()
        self.assertEqual(self.send(client, f"payments/{order.pk}/mark-paid/").status_code, 200)
        self.assertEqual(self.send(client, f"payments/{order.pk}/refund/", {"amount": 1, "reason": "x"}).status_code, 403)

    def test_search_and_filters(self):
        order, manager = self.order(), self.staff("Store manager")
        today = timezone.localdate()
        for query, count in {
            f"search={order.order_number}": 1, "search=asha": 1, "search=nobody": 0, "status=pending": 1,
            "status=packed": 0, f"date_from={today}&date_to={today}": 1, f"date_from={today + timedelta(days=1)}": 0,
            f"customer={self.customer.pk}": 1, "customer=999999": 0,
        }.items():
            self.assertEqual(self.get(manager, f"orders/?{query}").json()["count"], count, query)
        self.assertEqual(self.get(manager, "orders/?status=bad").status_code, 400)


class CatalogueTests(AdminApiTest):
    def setUp(self):
        super().setUp()
        self.manager = self.staff("Store manager")
        self.other = self.make_product(stock_quantity=10)

    def create(self, **changes):
        data = {
            "name": "Zinc 50 mg", "sku": "Z-50", "brand": "Vitanest", "category": self.other.category_id,
            "pack_size": "30 tablets", "price": "120", "discount_price": "", "stock_quantity": 5, "summary": "s",
            "description": "d", "directions": "d", "safety": "s", "highlights": '["Vegan"]',
            "details": '[{"label": "Form", "value": "Tablet"}]', "is_active": "true", "product_image": png(),
        }
        return self.manager.post("/api/admin/products/", {**data, **changes}, format="multipart")

    def test_bad_products_are_refused(self):
        for bad in (
            {"price": "0"}, {"discount_price": "120"}, {"product_image": ""}, {"highlights": '{"a": 1}'},
            {"sku": self.other.sku}, {"stock_quantity": -1}, {"product_image": pdf()},
        ):
            self.assertEqual(self.create(**bad).status_code, 400, bad)

    def test_add_edit_and_hide(self):
        response = self.create()
        self.assertEqual(response.status_code, 201, response.content)
        product = response.json()
        self.assertEqual((product["slug"], product["highlights"]), ("zinc-50-mg", ["Vegan"]))
        shop = f"/api/products/{product['slug']}/"
        self.assertEqual(self.client.get(shop).json()["stock_quantity"], 5)
        self.assertEqual(self.create(sku="Z-51").json()["slug"], "zinc-50-mg-2")

        url = f"products/{product['id']}/"
        self.assertEqual(self.send(self.manager, url, {"discount_price": 130}, "patch").status_code, 400)
        change = {"discount_price": 99, "requires_prescription": True, "stock_quantity": 999}
        self.assertEqual(self.send(self.manager, url, change, "patch").status_code, 200)
        seen = self.client.get(shop).json()
        self.assertEqual((seen["discount_price"], seen["requires_prescription"], seen["stock_quantity"]), (99, True, 5))
        self.send(self.manager, url, {"is_active": False}, "patch")
        self.assertEqual(self.client.get(shop).status_code, 404)

        image = self.manager.post(f"/api/admin/{url}images/", {"image": png(), "alt": "Side"}, format="multipart")
        self.assertEqual(image.status_code, 201)
        self.assertEqual(self.send(self.manager, f"{url}images/{image.json()['id']}/", method="delete").status_code, 204)
        self.assertEqual(self.send(self.manager, url, method="delete").status_code, 204)
        self.assertTrue(LogEntry.objects.filter(user=self.manager.user, object_id=product["id"], action_flag=3).exists())

    def test_ordered_products_and_used_categories_cannot_be_deleted(self):
        self.order(self.other)
        for path in (f"products/{self.other.pk}/", f"categories/{self.other.category_id}/"):
            self.assertEqual(self.send(self.manager, path, method="delete").status_code, 409)

    def test_stock(self):
        inventory = self.staff(email="inv@example.com", access={"inventory": "manage"})
        url = f"products/{self.other.pk}/"
        self.assertEqual(self.send(inventory, f"{url}stock/", {"change": -3}).json()["stock_quantity"], 7)
        self.assertEqual(self.send(inventory, f"{url}stock/", {"change": -8}).status_code, 400)
        self.assertEqual(self.send(inventory, f"{url}stock/", {"change": 0}).status_code, 400)
        self.assertEqual(self.send(inventory, url, {"price": 1}, "patch").status_code, 403)
        self.assertEqual(self.get(inventory, "products/?stock=low").json()["count"], 1)
        self.send(inventory, f"{url}stock/", {"change": -7})
        self.assertEqual(self.get(inventory, "products/?stock=out").json()["results"][0]["stock_level"], "out")

    def test_categories(self):
        data = {"name": "Eye Care", "description": "d", "image": png(), "image_alt": "a"}
        response = self.manager.post("/api/admin/categories/", data, format="multipart")
        self.assertEqual((response.status_code, response.json()["slug"]), (201, "eye-care"))


class PeopleAndContentTests(AdminApiTest):
    def test_customer_details_and_blocking(self):
        order, manager = self.order(), self.staff("Store manager")
        self.shopper.post("/api/accounts/addresses/", ADDRESS, format="json")
        url = f"customers/{self.customer.pk}/"
        detail = self.get(manager, url)
        self.assertEqual((detail.json()["order_count"], detail.json()["total_spent"]), (1, float(order.total_amount)))
        self.assertEqual(detail.json()["addresses"][0]["city"], "Pune")
        for secret in ("password", "md5", self.customer.password):
            self.assertNotIn(secret, detail.content.decode())
        self.send(manager, url, {"is_active": False, "email": "x@example.com", "is_staff": True}, "patch")
        self.customer.refresh_from_db()
        self.assertEqual((self.customer.is_active, self.customer.email, self.customer.is_staff), (False, "asha@example.com", False))
        self.assertEqual(self.shopper.get("/api/orders/").status_code, 401)

    def test_hidden_reviews_leave_the_shop_and_the_rating(self):
        product, manager = self.make_product(), self.staff("Store manager")
        review = Review.objects.create(user=self.customer, product=product, rating=1, comment="Rude words")
        url = f"reviews/{review.pk}/"
        response = self.send(manager, url, {"is_visible": False, "comment": "Nice", "rating": 5}, "patch")
        self.assertEqual((response.json()["comment"], response.json()["rating"]), ("Rude words", 1))
        product.refresh_from_db()
        self.assertEqual(product.review_count, 0)
        self.assertEqual(self.client.get(f"/api/products/{product.pk}/reviews/").json()["count"], 0)
        self.assertEqual(self.send(manager, url, method="delete").status_code, 204)

    def test_articles_messages_subscribers_and_settings(self):
        manager = self.staff("Store manager")
        sections = '[{"heading": "One", "paragraphs": ["Text"]}]'
        data = {"title": "Sleep well", "excerpt": "e", "topic": "t", "image": png(), "image_alt": "a", "sections": sections}
        article = manager.post("/api/admin/articles/", data, format="multipart")
        self.assertEqual(article.status_code, 201, article.content)
        self.assertEqual(self.client.get("/api/articles/sleep-well/").status_code, 404)
        self.send(manager, f"articles/{article.json()['id']}/", {"is_published": True}, "patch")
        self.assertEqual(self.client.get("/api/articles/sleep-well/").status_code, 200)
        self.assertEqual(Article.objects.get().title, "Sleep well")

        message = ContactMessage.objects.create(name="A", email="a@b.co", topic="T", message="M")
        self.send(manager, f"messages/{message.pk}/", {"is_resolved": True, "message": "changed"}, "patch")
        message.refresh_from_db()
        self.assertEqual((message.is_resolved, message.message), (True, "M"))
        subscriber = NewsletterSubscriber.objects.create(email="a@b.co")
        self.assertEqual(self.send(manager, f"subscribers/{subscriber.pk}/", method="delete").status_code, 204)

        self.assertEqual(self.send(manager, "settings/", {"opening_hours": "always"}, "patch").status_code, 400)
        self.assertEqual(self.send(manager, "settings/", {"delivery_fee": 75, "phone": "+91 11111 11111"}, "patch").status_code, 200)
        self.assertEqual(self.client.get("/api/pharmacy/settings/").json()["delivery"]["fee"], 75)

    def test_dashboard_numbers(self):
        call_command("seed_demo", stdout=StringIO())
        self.order(self.make_product("Zinc", stock_quantity=3), 2)
        data = self.get(self.superuser(), "dashboard/?days=7").json()
        self.assertEqual((data["total_orders"], data["pending_orders"], data["total_customers"]), (1, 1, 1))
        self.assertEqual(data["total_products"], 33)
        self.assertEqual(len(data["sales"]), 7)
        self.assertEqual((data["sales"][-1]["orders"], data["sales"][-1]["amount"]), (1, data["recent_orders"][0]["total_amount"]))
        self.assertEqual(data["recent_orders"][0]["item_count"], 2)
        self.assertIn("Zinc", [item["name"] for item in data["low_stock"]])
