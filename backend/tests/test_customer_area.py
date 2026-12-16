"""Saved addresses, reviews after purchase, and the upgrade of older databases."""
from importlib import import_module

from django.apps import apps
from django.contrib.auth.models import Group

from accounts.models import Address
from orders.models import Order

from .base import ADDRESS, ApiTest


class AddressTests(ApiTest):
    def setUp(self):
        super().setUp()
        self.user = self.make_user()
        self.client = self.browser(self.user)
        self.other = self.browser(self.make_user("ben@example.com"))

    def save(self, client=None, **extra):
        return self.post("accounts/addresses/", {**ADDRESS, **extra}, client)

    def test_there_is_always_one_default(self):
        first, second = self.save(label="Home").json(), self.save(label="Work").json()
        self.assertEqual((first["is_default"], second["is_default"]), (True, False))
        url = f"/api/accounts/addresses/{second['id']}/"
        self.client.patch(url, {"is_default": True}, format="json")
        self.assertEqual(list(Address.objects.values_list("label", "is_default")), [("Work", True), ("Home", False)])
        self.client.patch(url, {"is_default": False}, format="json")
        self.assertEqual(Address.objects.filter(is_default=True).count(), 1)
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertTrue(Address.objects.get().is_default)

    def test_addresses_are_private_and_checked(self):
        address = self.save().json()
        url = f"/api/accounts/addresses/{address['id']}/"
        self.assertEqual(self.other.get("/api/accounts/addresses/").json(), [])
        for method in (self.other.get, self.other.patch, self.other.delete):
            self.assertEqual(method(url).status_code, 404)
        self.assertEqual(self.save(postal_code="1").status_code, 400)
        self.save(self.other, user=self.user.pk)
        self.assertEqual(self.user.addresses.count(), 1)
        self.assertEqual(self.browser().get("/api/accounts/addresses/").status_code, 401)

    def test_number_of_addresses_is_limited(self):
        codes = [self.save().status_code for _ in range(11)]
        self.assertEqual((codes[9], codes[10]), (201, 400))


class OrderAreaTests(ApiTest):
    def test_review_is_offered_once_after_delivery(self):
        product, client = self.make_product(), self.browser(self.make_user())
        order = self.deliver(product, client)
        url = f"/api/orders/{order.pk}/"
        self.assertTrue(client.get(url).json()["items"][0]["can_review"])
        other = self.browser(self.make_user("ben@example.com"))
        self.assertEqual(other.get(url).status_code, 404)
        self.assertEqual(self.post(f"products/{product.pk}/reviews/", {"rating": 5}, other).status_code, 403)
        self.assertEqual(self.post(f"products/{product.pk}/reviews/", {"rating": 5}, client).status_code, 201)
        self.assertFalse(client.get(url).json()["items"][0]["can_review"])

    def test_cancelled_order_shows_in_tracking(self):
        client = self.browser(self.make_user())
        self.add(self.make_product(), client=client)
        order = self.checkout(client).json()
        self.assertEqual([step["status"] for step in order["history"]], ["pending"])
        cancelled = self.post(f"orders/{order['id']}/cancel/", client=client).json()
        self.assertEqual([step["status"] for step in cancelled["history"]], ["pending", "cancelled"])


class UpgradeTests(ApiTest):
    def test_older_databases_get_history_and_permissions(self):
        client = self.browser(self.make_user())
        order = self.deliver(self.make_product(), client)
        order.history.all().delete()
        manager = Group.objects.get(name="Store manager")
        manager.permissions.filter(codename="refund_payment").delete()
        upgrade = import_module("core.migrations.0001_upgrade_staff_and_history")
        for _ in range(2):  # safe to repeat
            upgrade.update_roles(apps, None)
            upgrade.start_history(apps, None)
        self.assertEqual(list(Order.objects.get().history.values_list("status", flat=True)), ["pending", "delivered"])
        self.assertTrue(manager.permissions.filter(codename="refund_payment").exists())
