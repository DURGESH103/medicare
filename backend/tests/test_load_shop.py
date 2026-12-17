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
        self.assertEqual(shown.count(), 61)
        self.assertFalse(shown.exclude(sku__startswith="MC-").exists())
        self.assertFalse(shown.filter(requires_prescription=True).exists())
        self.assertEqual(Product.objects.count(), samples + 62)  # nothing was deleted
        # Same name as a hidden sample, so it needs its own address.
        self.assertEqual(Product.objects.get(sku="MC-0005").slug, "digital-thermometer-mc-0005")
        hidden = Category.objects.filter(is_active=False).order_by("slug").values_list("slug", flat=True)
        self.assertEqual(list(hidden), ["healthcare-devices", "vitamins-supplements"])
        self.assertEqual(Category.objects.filter(is_active=True).count(), 13)

    def test_keeps_a_sample_category_with_own_products(self):
        run("seed_demo")
        self.make_product(category=Category.objects.get(slug="vitamins-supplements"))
        run("load_shop")
        self.assertTrue(Category.objects.get(slug="vitamins-supplements").is_active)

    def test_adds_the_later_products_to_a_running_shop(self):
        """A shop that was opened with the first 15 products only."""
        run("load_shop")
        Product.objects.filter(sku__gt="MC-0015").delete()
        Category.objects.filter(position__gt=5).delete()
        Category.objects.filter(slug="vitamins").update(description="Changed in the dashboard", is_active=False)
        Product.objects.filter(sku="MC-0001").update(price=250)
        run("load_shop")
        self.assertEqual((Product.objects.count(), Category.objects.count()), (61, 13))
        self.assertEqual(Product.objects.get(sku="MC-0001").price, 250)
        vitamins = Category.objects.get(slug="vitamins")
        self.assertEqual((vitamins.description, vitamins.is_active), ("Changed in the dashboard", False))

    def test_runs_once(self):
        run("load_shop")
        self.assertEqual(Product.objects.count(), 61)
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

    def test_adds_medicines_that_cannot_be_ordered(self):
        """A shop that already has the first two lists."""
        run("load_shop")
        Product.objects.filter(sku__gt="MC-0049").delete()
        Category.objects.filter(slug="medicines").delete()
        run("load_shop")
        medicines = Product.objects.public().filter(category__slug="medicines")
        self.assertEqual((medicines.count(), Product.objects.count()), (12, 61))
        self.assertFalse(medicines.filter(stock_quantity__gt=0).exists())
        self.client.force_authenticate(self.make_user("buyer@example.com"))
        answer = self.client.post("/api/cart/add/", {"product_id": medicines.first().pk, "quantity": 1}, format="json")
        self.assertEqual(answer.status_code, 400, answer.content)
        self.assertIn("out of stock", answer.content.decode())
