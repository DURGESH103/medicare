from io import StringIO

from django.core.management import call_command
from django.db import IntegrityError, transaction

from categories.models import Category
from products.models import Product
from reviews.models import Review

from .base import ApiTest


class CatalogueTests(ApiTest):
    """Uses the sample catalogue, so this also tests `seed_demo`."""

    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", stdout=StringIO())

    def get(self, path=""):
        response = self.client.get(f"/api/products/{path}")
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def find(self, query=""):
        return self.get(f"?page_size=1000&{query}")["results"]

    @staticmethod
    def paid(item):
        return item["price"] if item["discount_price"] is None else item["discount_price"]

    def test_seeding_again_keeps_edits(self):
        Product.objects.filter(sku="SKU-0002").update(name="Edited")
        call_command("seed_demo", stdout=StringIO())
        self.assertEqual(Product.objects.count(), 32)
        self.assertEqual(Product.objects.get(sku="SKU-0002").name, "Edited")

    def test_detail_by_id_and_slug(self):
        product = self.get("paracetamol-500mg/")
        self.assertEqual(self.get(f"{product['id']}/"), product)
        self.assertEqual((product["price"], product["discount_price"]), (45, 38))
        self.assertEqual(product["category"]["slug"], "medicines")
        self.assertTrue(product["product_image"].startswith("/media/products/"))
        self.assertEqual(len(product["additional_images"]), 2)
        for missing in ("999999", "9" * 40, "nope"):
            self.assertEqual(self.client.get(f"/api/products/{missing}/").status_code, 404)

    def test_pages_cover_every_product_once(self):
        seen, page = [], 1
        while True:
            data = self.get(f"?page={page}&ordering=recommended")
            seen += [item["id"] for item in data["results"]]
            if not data["next"]:
                break
            page += 1
        self.assertEqual((data["count"], len(seen), len(set(seen))), (32, 32, 32))

    def test_featured_and_bestsellers(self):
        for path, field in (("featured/", "is_featured"), ("bestsellers/", "is_best_seller")):
            results = self.get(path)["results"]
            self.assertTrue(results and all(item[field] for item in results))

    def test_search(self):
        found = self.get("search/?q=CUREVA paracetamol")["results"]
        self.assertEqual([item["slug"] for item in found], ["paracetamol-500mg"])
        self.assertEqual(self.find("q=cureva diapers"), [])
        self.assertEqual(self.find("q=' OR 1=1 --"), [])

    def test_filters(self):
        both = self.find("category=baby-care&category=medicines")
        self.assertEqual({item["category"]["slug"] for item in both}, {"baby-care", "medicines"})
        by_id = Category.objects.get(slug="baby-care").pk
        self.assertEqual({item["category"]["slug"] for item in self.find(f"category={by_id}")}, {"baby-care"})
        self.assertEqual(self.find("category=unknown"), [])
        priced = self.find("min_price=100&max_price=300")
        self.assertTrue(priced and all(100 <= self.paid(item) <= 300 for item in priced))
        offers = self.find("on_offer=true")
        self.assertTrue(offers and all(item["discount_price"] for item in offers))
        self.assertTrue(all(item["stock_quantity"] > 0 for item in self.find("in_stock=true")))

    def test_ordering_uses_the_price_customers_pay(self):
        prices = [self.paid(item) for item in self.find("ordering=price")]
        self.assertEqual(prices, sorted(prices))
        ratings = [item["rating_average"] for item in self.find("ordering=-rating")]
        self.assertEqual(ratings, sorted(ratings, reverse=True))

    def test_bad_filters_return_a_readable_error(self):
        for query in ("min_price=abc", "ordering=password"):
            response = self.client.get(f"/api/products/?{query}")
            self.assertEqual(response.status_code, 400)
            self.assertIsInstance(response.json()["detail"], str)

    def test_hidden_products_and_categories(self):
        Product.objects.filter(slug="paracetamol-500mg").update(is_active=False)
        self.assertEqual(self.client.get("/api/products/paracetamol-500mg/").status_code, 404)
        Category.objects.filter(slug="baby-care").update(is_active=False)
        self.assertEqual(self.find("category=baby-care"), [])
        self.assertNotIn("baby-care", [item["slug"] for item in self.client.get("/api/categories/").json()])

    def test_category_counts(self):
        categories = self.client.get("/api/categories/").json()
        self.assertEqual(categories[0]["slug"], "medicines")
        self.assertEqual(sum(item["product_count"] for item in categories), 32)

    def test_list_does_not_query_per_product(self):
        with self.assertNumQueries(3):  # count, products, images
            self.find()

    def test_database_rejects_invalid_prices(self):
        for change in ({"price": 0}, {"price": 10, "discount_price": 10}):
            with self.assertRaises(IntegrityError), transaction.atomic():
                Product.objects.filter(slug="cetirizine-10mg").update(**change)

    def test_catalogue_is_read_only(self):
        for method in (self.client.post, self.client.put, self.client.delete):
            self.assertIn(method("/api/products/").status_code, (401, 403, 405))


class ReviewTests(ApiTest):
    def test_reviews_set_the_rating(self):
        product = self.make_product()
        url = f"products/{product.pk}/reviews/"
        self.assertEqual(self.post(url, {"rating": 5}).status_code, 401)
        first, second = self.browser(self.make_user()), self.browser(self.make_user("ben@example.com"))
        self.assertEqual(self.post(url, {"rating": 5}, first).status_code, 403)
        for browser in (first, second):
            self.deliver(product, browser)
        self.assertEqual(self.post(url, {"rating": 6}, first).status_code, 400)
        self.assertEqual(self.post(url, {"rating": 5, "comment": "Good"}, first).status_code, 201)
        self.assertEqual(self.post(url, {"rating": 4}, first).status_code, 400)
        self.assertEqual(self.post(url, {"rating": 2}, second).status_code, 201)
        product.refresh_from_db()
        self.assertEqual((float(product.rating_average), product.review_count), (3.5, 2))
        public = self.client.get(f"/api/{url}")
        self.assertEqual(public.json()["results"][0]["author"], "Asha")
        self.assertNotIn("example.com", public.content.decode())
        Review.objects.first().delete()
        product.refresh_from_db()
        self.assertEqual(product.review_count, 1)


class SiteTests(ApiTest):
    def test_public_content(self):
        call_command("seed_demo", stdout=StringIO())
        self.assertEqual(self.client.get("/api/health/").json()["database"], "ok")
        info = self.client.get("/api/pharmacy/settings/").json()
        self.assertEqual(info["opening_hours"][1], {"days": "Sunday", "time": "9:00 am – 8:00 pm"})
        self.assertEqual(info["delivery"]["free_above"], 499)
        self.assertEqual(len(self.client.get("/api/articles/").json()), 6)
        self.assertEqual(self.client.get("/api/articles/nope/").status_code, 404)

    def test_contact_and_newsletter(self):
        message = {"name": "A", "email": "a@example.com", "topic": "Order", "message": "Hi"}
        self.assertEqual(self.post("contact/", message).status_code, 201)
        self.assertEqual(self.post("contact/", {**message, "email": "x"}).status_code, 400)
        for _ in range(2):
            self.assertEqual(self.post("newsletter/", {"email": "a@example.com"}).status_code, 201)

    def test_documentation_loads(self):
        # Open in development, staff only in production.
        for path in ("schema", "docs", "redoc"):
            self.assertIn(self.client.get(f"/api/{path}/").status_code, (200, 401))
