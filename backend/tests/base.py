import tempfile
from datetime import timedelta
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TransactionTestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient, APITestCase

from categories.models import Category
from orders.services import change_status
from pharmacy.models import Prescription
from products.models import Product

ORIGIN = "http://localhost:3000"
PASSWORD = "correct-horse-battery"
ADDRESS = {
    "full_name": "Asha Rao",
    "phone": "98765 43210",
    "email": "asha@example.com",
    "line1": "1 Test Road",
    "city": "Pune",
    "region": "Maharashtra",
    "postal_code": "411001",
}


def png(name="photo.png", size=(8, 8)):
    data = BytesIO()
    Image.new("RGB", size, "teal").save(data, "PNG")
    return SimpleUploadedFile(name, data.getvalue(), "image/png")


def pdf(name="prescription.pdf"):
    return SimpleUploadedFile(name, b"%PDF-1.4 test", "application/pdf")


class Factory:
    """Shared helpers. Uploads go to a temporary folder."""

    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        override = override_settings(
            MEDIA_ROOT=f"{folder.name}/public",
            PRIVATE_MEDIA_ROOT=f"{folder.name}/private",
            SECURE_SSL_REDIRECT=False,
            CORS_ALLOWED_ORIGINS=[ORIGIN],
            CSRF_TRUSTED_ORIGINS=[ORIGIN],
            PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"],
        )
        override.enable()
        cls.addClassCleanup(folder.cleanup)
        cls.addClassCleanup(override.disable)
        super().setUpClass()

    def setUp(self):
        cache.clear()  # rate limits
        self.client = self.browser()

    def browser(self, user=None):
        """A client that behaves like a browser on the storefront."""
        client = APIClient(HTTP_ORIGIN=ORIGIN)
        if user:
            response = client.post(
                "/api/accounts/login/", {"email": user.email, "password": PASSWORD}, format="json"
            )
            assert response.status_code == 200, response.content
            cache.clear()
        return client

    def make_user(self, email="asha@example.com", **extra):
        return get_user_model().objects.create_user(email, PASSWORD, **{"full_name": "Asha Rao", **extra})

    def make_product(self, name="Vitamin C", **extra):
        category, _ = Category.objects.get_or_create(
            slug="vitamins", defaults={"name": "Vitamins", "description": "d", "image": "c.webp", "image_alt": "a"}
        )
        slug = name.lower().replace(" ", "-")
        defaults = {
            "slug": slug,
            "sku": slug.upper(),
            "brand": "Vitanest",
            "category": category,
            "pack_size": "60 tablets",
            "price": "200.00",
            "stock_quantity": 20,
            "product_image": "p.webp",
            "summary": "s",
            "description": "d",
            "directions": "d",
            "safety": "s",
        }
        return Product.objects.create(name=name, **{**defaults, **extra})

    def make_prescription(self, user, product, status="approved", quantity=2, days=30, **extra):
        return Prescription.objects.create(
            user=user,
            product=product,
            status=status,
            approved_quantity=quantity,
            valid_until=timezone.localdate() + timedelta(days=days),
            patient_name="Asha Rao",
            phone="9876543210",
            file=pdf(),
            file_name="scan.pdf",
            **extra,
        )

    def post(self, path, data=None, client=None, **kwargs):
        return (client or self.client).post(f"/api/{path}", data or {}, format="json", **kwargs)

    def add(self, product, quantity=1, client=None):
        return self.post("cart/add/", {"product_id": product.pk, "quantity": quantity}, client)

    def checkout(self, client=None, **extra):
        return self.post("orders/checkout/", {"delivery_address": ADDRESS, "payment_method": "cod", **extra}, client)

    def deliver(self, product, client):
        """Orders a product as this customer and delivers it."""
        self.add(product, client=client)
        order_id = self.checkout(client).json()["id"]
        for status in ("confirmed", "delivered"):
            order = change_status(order_id, status, None)
        return order


class ApiTest(Factory, APITestCase):
    pass


class RaceTest(Factory, TransactionTestCase):
    """Commits for real, so separate connections can compete."""
