"""
Replaces the sample shop with this pharmacy's own details and products, from core/shop.

Each part runs once, so later changes made in the dashboard are never overwritten:
- the details and first products, only while the settings still hold the sample phone number
- each later list, only while the shop has the first products and none of that list
"""
import csv
import json
from pathlib import Path

from django.core.files import File
from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Q
from django.utils.text import slugify

from categories.models import Category
from pharmacy.models import PharmacySettings
from products.models import Product

CORE = Path(__file__).resolve().parents[2]
# Lists added after the first one, oldest first. Product codes continue from list to list, so never
# change the order or add rows to a list that is already live: make a new list.
# Medicines have no stock, because they may only be sold with a pharmacy licence.
LATER = ("more", "medicines")


def read_json(name):
    return json.loads((CORE / name).read_text(encoding="utf-8"))


def read_products(name, start=1):
    """The rows of a product list by product code."""
    with (CORE / name).open(encoding="utf-8", newline="") as file:
        return {f"MC-{number:04}": row for number, row in enumerate(csv.DictReader(file), start)}


def image(path):
    return File((CORE / path).open("rb"), name=Path(path).name)


class Command(BaseCommand):
    help = "Puts this pharmacy's details and products in place of the samples, once. Samples are hidden, not deleted."

    @transaction.atomic
    def handle(self, *args, **options):
        self.load_first()
        self.load_more()

    def load_first(self):
        PharmacySettings.load()
        settings = PharmacySettings.objects.select_for_update().get(pk=1)
        if settings.phone != PharmacySettings.DEFAULTS["phone"]:
            self.stdout.write("The shop already has its own details.")
            return

        shop = read_json("shop/shop.json")
        for field, value in shop["settings"].items():
            setattr(settings, field, value)
        settings.full_clean()
        settings.save()

        self.hide_samples(keep={item["slug"] for item in shop["categories"]})
        categories = {item["name"]: self.category(item, place) for place, item in enumerate(shop["categories"])}
        rows = read_products("shop/products.csv")
        for sku, row in rows.items():
            self.add_product(row, sku, categories, row["Name"] in shop["featured"])
        self.stdout.write(self.style.SUCCESS(f"Loaded the pharmacy's details and {len(rows)} products"))

    def load_more(self):
        first = read_products("shop/products.csv")
        if not Product.objects.filter(sku__in=first).exists():
            return  # another pharmacy's shop
        known, start = read_json("shop/shop.json")["categories"], len(first) + 1
        for name in LATER:
            rows = read_products(f"shop/{name}.csv", start)
            added = read_json(f"shop/{name}.json")["categories"]
            if not Product.objects.filter(sku__in=rows).exists():
                self.add_list(rows, known, added)
            known, start = known + added, start + len(rows)

    def add_list(self, rows, known, added):
        categories = {}
        for place, item in enumerate(known + added):
            # Categories that are already in use keep what was changed in the dashboard.
            saved = Category.objects.filter(slug=item["slug"]).first() if item in known else None
            categories[item["name"]] = saved or self.category(item, place)
        for sku, row in rows.items():
            self.add_product(row, sku, categories)
        self.stdout.write(self.style.SUCCESS(f"Added {len(added)} categories and {len(rows)} more products"))

    def hide_samples(self, keep):
        samples = read_json("seed/demo.json")
        Product.objects.filter(sku__in=[item["sku"] for item in samples["products"]]).update(is_active=False)
        # A sample category stays if it holds products that were added by hand.
        Category.objects.filter(slug__in={item["slug"] for item in samples["categories"]} - keep).exclude(
            pk__in=Product.objects.filter(is_active=True).values("category")
        ).update(is_active=False)

    def category(self, item, position):
        category = Category.objects.filter(Q(slug=item["slug"]) | Q(name=item["name"])).first()
        if not category:
            category = Category(slug=item["slug"], image=image(item["image"]), image_alt=item["image_alt"])
        category.name, category.description = item["name"], item["description"]
        category.position, category.is_active = position, True
        category.full_clean()
        category.save()
        return category

    def add_product(self, row, sku, categories, featured=False):
        slug = slugify(row["Name"])
        if Product.objects.filter(slug=slug).exists():  # a hidden sample has the same name
            slug = f"{slug}-{sku.lower()}"
        product = Product(
            name=row["Name"],
            slug=slug,
            sku=sku,
            brand=row["Brand"],
            category=categories[row["Category"]],
            pack_size=row["Pack size"],
            price=row["Price"],
            discount_price=row["Offer price"] or None,
            stock_quantity=row["Stock"],
            product_image=image(f"shop/images/{row['Picture file name']}"),
            summary=row["Description"] + ".",
            description=f"{row['Description']}. Pack size: {row['Pack size']}.",
            directions=row["How to use"] + ".",
            safety=row["Safety information"] + ".",
            requires_prescription=row["Prescription needed (yes/no)"].strip().lower() == "yes",
            is_featured=featured,
        )
        product.full_clean()
        product.save()
