from io import StringIO

from django.core.management import call_command

from categories.models import Category
from pharmacy.models import PharmacySettings
from products.models import Product

from .base import ApiTest


def run(name):
    call_command(name, stdout=StringIO())


class LoadShopTests(ApiTest):
    def test_replaces_the_samples(self):
        run("seed_demo")
        samples = Product.objects.count()
        mine = self.make_product(category=Category.objects.get(slug="baby-care"))
        run("load_shop")

        saved = self.client.get("/api/pharmacy/settings/").json()
        self.assertEqual((saved["pharmacy_name"], saved["phone"]), ("MediCare Pharmacy", "+91 91998 32950"))
        self.assertEqual([link["platform"] for link in saved["social_links"]], ["instagram", "facebook"])
        self.assertEqual(
            [item["days"] for item in saved["opening_hours"]], ["Monday to Saturday", "Sunday"]
        )

        shown = Product.objects.public().exclude(pk=mine.pk)
        self.assertEqual(shown.count(), 15)
        self.assertFalse(shown.exclude(sku__startswith="MC-").exists())
        self.assertFalse(shown.filter(requires_prescription=True).exists())
        self.assertEqual(Product.objects.count(), samples + 16)  # nothing was deleted
        # Same name as a hidden sample, so it needs its own address.
        self.assertEqual(Product.objects.get(sku="MC-0005").slug, "digital-thermometer-mc-0005")
        # Kept, because it holds a product that was added by hand.
        self.assertEqual(
            list(Category.objects.filter(is_active=True).order_by("slug").values_list("slug", flat=True)),
            ["baby-care", "first-aid", "healthcare-essentials", "hygiene", "medical-devices", "personal-care", "vitamins"],
        )

    def test_runs_once(self):
        run("load_shop")
        self.assertEqual(Product.objects.count(), 15)
        Product.objects.filter(sku="MC-0001").update(price=250, is_active=False)
        PharmacySettings.objects.update(city="Madurai")
        run("load_shop")
        product = Product.objects.get(sku="MC-0001")
        self.assertEqual((product.price, product.is_active), (250, False))
        self.assertEqual(PharmacySettings.load().city, "Madurai")

    def test_keeps_details_saved_in_the_dashboard(self):
        settings = PharmacySettings.load()
        settings.phone = "+91 98765 43210"
        settings.save()
        run("load_shop")
        self.assertFalse(Product.objects.exists())
