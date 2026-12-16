import json
from datetime import datetime
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.files import File
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from categories.models import Category
from pharmacy.models import Article, PharmacySettings
from products.models import Product, ProductImage
from reviews.models import Review

SEED = Path(__file__).resolve().parents[2] / "seed"


def image(name):
    path = SEED / "images" / name
    return File(path.open("rb"), name=path.name)


class Command(BaseCommand):
    help = "Adds the sample catalogue, articles and reviews. Existing records are left unchanged."

    def add_arguments(self, parser):
        parser.add_argument("--if-empty", action="store_true", help="Do nothing if the shop already has categories.")

    @transaction.atomic
    def handle(self, *args, **options):
        if options["if_empty"] and Category.objects.exists():
            return
        data = json.loads((SEED / "demo.json").read_text(encoding="utf-8"))
        PharmacySettings.load()
        added = {"categories": 0, "products": 0, "articles": 0}

        for position, item in enumerate(data["categories"]):
            if not Category.objects.filter(slug=item["slug"]).exists():
                Category.objects.create(**{**item, "image": image(item["image"])}, position=position)
                added["categories"] += 1
        categories = {category.slug: category for category in Category.objects.all()}

        reviewers = [self.reviewer(letter) for letter in "ABCD"]
        for item in data["products"]:
            if Product.objects.filter(sku=item["sku"]).exists():
                continue
            main, *others = item.pop("images")
            rating = item.pop("sample_rating")
            product = Product.objects.create(
                **{
                    **item,
                    "category": categories[item["category"]],
                    "created_at": timezone.make_aware(datetime.fromisoformat(item["created_at"])),
                    "product_image": image(main),
                }
            )
            for position, extra in enumerate(others):
                ProductImage.objects.create(product=product, image=image(extra["image"]), alt=extra["alt"], position=position)
            # Four real rows whose average is close to the sample rating.
            total = round(rating * len(reviewers))
            for index, user in enumerate(reviewers):
                stars = total // len(reviewers) + (index < total % len(reviewers))
                Review.objects.create(user=user, product=product, rating=stars, comment="Sample review for demonstration.")
            added["products"] += 1

        for position, item in enumerate(data["articles"]):
            if not Article.objects.filter(slug=item["slug"]).exists():
                Article.objects.create(**{**item, "image": image(item["image"])}, position=position, is_published=True)
                added["articles"] += 1

        self.stdout.write(self.style.SUCCESS("Added " + ", ".join(f"{n} {name}" for name, n in added.items())))

    def reviewer(self, letter):
        """Accounts that own the sample reviews. They cannot sign in."""
        User = get_user_model()
        email = f"sample-customer-{letter.lower()}@example.com"
        return User.objects.filter(email=email).first() or User.objects.create_user(
            email, full_name=f"Sample Customer {letter}", is_active=False
        )
