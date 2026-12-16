from datetime import timedelta
from io import StringIO

from django.contrib.auth.models import Group
from django.core.management import call_command
from django.test import Client
from django.utils import timezone

from orders.models import Order
from pharmacy.models import ContactMessage, PharmacySettings, Prescription
from products.models import Product

from .base import ApiTest


class AdminTests(ApiTest):
    def setUp(self):
        super().setUp()
        self.customer = self.make_user()

    def admin(self, role=None, **extra):
        user = self.make_user(f"{(role or 'staff').split()[0].lower()}@example.com", is_staff=True, **extra)
        if role:
            user.groups.add(Group.objects.get(name=role))
        client = Client()
        client.force_login(user)
        return client

    def review(self, client, prescription, **change):
        data = {
            "status": "approved",
            "product": prescription.product_id or "",
            "approved_quantity": 2,
            "valid_until": timezone.localdate() + timedelta(days=10),
            "reviewer_note": "",
            **change,
        }
        response = client.post(f"/admin/pharmacy/prescription/{prescription.pk}/change/", data)
        prescription.refresh_from_db()
        return response

    def place_order(self, quantity=2):
        product = self.make_product(stock_quantity=10)
        browser = self.browser(self.customer)
        self.add(product, quantity, browser)
        return product, Order.objects.get(pk=self.checkout(browser).json()["id"])

    def test_customers_and_staff_without_a_role_are_kept_out(self):
        client = Client()
        client.force_login(self.customer)
        self.assertEqual(client.get("/admin/").status_code, 302)
        self.assertEqual(self.admin().get("/admin/orders/order/").status_code, 403)

    def test_every_admin_page_loads(self):
        call_command("seed_demo", stdout=StringIO())
        self.place_order()
        medicine = Product.objects.filter(requires_prescription=True).first()
        self.make_prescription(self.customer, medicine, status="pending")
        ContactMessage.objects.create(name="A", email="a@b.co", topic="T", message="M")
        admin = self.admin(is_superuser=True)
        from django.contrib import admin as site

        for model, options in site.site._registry.items():
            base = f"/admin/{model._meta.app_label}/{model._meta.model_name}/"
            self.assertEqual(admin.get(base, follow=True).status_code, 200, base)
            self.assertIn(admin.get(f"{base}add/").status_code, (200, 403), base)
            row = model._default_manager.first()
            if row:
                self.assertEqual(admin.get(f"{base}{row.pk}/change/").status_code, 200, base)

    def test_pharmacist_approves_a_prescription(self):
        medicine = self.make_product("Amoxicillin", requires_prescription=True)
        prescription = self.make_prescription(self.customer, medicine, status="pending")
        browser = self.browser(self.customer)
        self.assertEqual(self.add(medicine, client=browser).status_code, 400)
        pharmacist = self.admin("Pharmacist")
        self.review(pharmacist, prescription)
        self.assertEqual((prescription.status, prescription.reviewed_by.email), ("approved", "pharmacist@example.com"))
        self.assertIsNotNone(prescription.reviewed_at)
        self.assertEqual(self.add(medicine, 2, browser).status_code, 200)

    def test_approval_must_be_complete(self):
        prescription = self.make_prescription(self.customer, None, status="pending")
        pharmacist = self.admin("Pharmacist")
        for change in ({}, {"status": "rejected"}):
            self.assertEqual(self.review(pharmacist, prescription, **change).status_code, 200)
            self.assertEqual(prescription.status, "pending")
        self.review(pharmacist, prescription, status="rejected", reviewer_note="Please send a clearer photo")
        self.assertEqual(prescription.status, "rejected")

    def test_only_pharmacists_see_and_review_prescriptions(self):
        medicine = self.make_product("Amoxicillin", requires_prescription=True)
        prescription = self.make_prescription(self.customer, medicine, status="pending")
        file_url = f"/admin/pharmacy/prescription/{prescription.pk}/file/"
        manager = self.admin("Store manager")
        self.assertEqual(self.review(manager, prescription).status_code, 403)
        self.assertEqual(prescription.status, "pending")
        self.assertEqual(manager.get(file_url).status_code, 403)
        self.assertEqual(Client().get(file_url).status_code, 302)
        response = self.admin("Pharmacist").get(file_url)
        self.assertEqual(b"".join(response.streaming_content), b"%PDF-1.4 test")
        self.assertIn("attachment", response["Content-Disposition"])

    def test_pharmacist_cannot_change_products(self):
        product = self.make_product()
        self.assertEqual(self.admin("Pharmacist").post(f"/admin/products/product/{product.pk}/delete/").status_code, 403)

    def test_manager_moves_and_cancels_an_order(self):
        product, order = self.place_order()
        manager = self.admin("Store manager")
        url = f"/admin/orders/order/{order.pk}/change/"
        inline = {f"items-{key}": 0 for key in ("TOTAL_FORMS", "INITIAL_FORMS")}
        manager.post(url, {"order_status": "packed", **inline})
        order.refresh_from_db()
        self.assertEqual(order.order_status, "packed")
        manager.post(url, {"order_status": "cancelled", **inline})
        order.refresh_from_db()
        product.refresh_from_db()
        self.assertEqual((order.order_status, product.stock_quantity), ("cancelled", 10))
        manager.post(url, {"order_status": "packed", **inline})
        order.refresh_from_db()
        self.assertEqual(order.order_status, "cancelled")

    def test_manager_records_a_payment(self):
        _, order = self.place_order()
        manager = self.admin("Store manager")
        manager.post("/admin/orders/payment/", {"action": "mark_paid", "_selected_action": [order.pk]})
        order.refresh_from_db()
        self.assertEqual(order.payment_status, "paid")

    def test_stock_changes_add_to_the_current_number(self):
        product = self.make_product(stock_quantity=10, product_image="products/x.webp")
        manager = self.admin("Store manager")
        fields = ["name", "slug", "sku", "brand", "pack_size", "price", "summary", "description", "directions", "safety"]
        data = {field: getattr(product, field) for field in fields}
        data |= {"category": product.category_id, "highlights": "[]", "details": "[]", "is_active": "on"}
        data |= {f"additional_images-{key}": 0 for key in ("TOTAL_FORMS", "INITIAL_FORMS")}
        url = f"/admin/products/product/{product.pk}/change/"
        self.assertEqual(manager.post(url, {**data, "stock_quantity": 999, "stock_change": -3}).status_code, 302)
        product.refresh_from_db()
        self.assertEqual(product.stock_quantity, 7)
        self.assertEqual(manager.post(url, {**data, "stock_change": -50}).status_code, 200)
        self.assertEqual(manager.post(url, {**data, "discount_price": 500}).status_code, 200)

    def test_delivery_settings_change_the_cart(self):
        PharmacySettings.load()
        PharmacySettings.objects.update(delivery_fee=80, free_delivery_above=1000)
        browser = self.browser(self.customer)
        self.assertEqual(self.add(self.make_product(), client=browser).json()["delivery_fee"], 80)
