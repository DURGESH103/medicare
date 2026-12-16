from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator, RegexValidator
from django.db import models
from django.db.models.functions import Coalesce
from django.utils import timezone

from categories.models import Category
from core.files import RandomName
from core.validators import validate_image


def validate_highlights(value):
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise ValidationError('Enter a list of text, like ["Easy to swallow", "No added sugar"]')


def validate_details(value):
    valid = isinstance(value, list) and all(
        isinstance(item, dict) and set(item) == {"label", "value"} and all(isinstance(v, str) for v in item.values())
        for item in value
    )
    if not valid:
        raise ValidationError('Enter a list like [{"label": "Form", "value": "Tablet"}]')


class ProductQuerySet(models.QuerySet):
    def public(self):
        return self.filter(is_active=True, category__is_active=True)

    def with_final_price(self):
        """Adds the price customers pay, for filtering and sorting."""
        return self.annotate(final_price=Coalesce("discount_price", "price"))


class Product(models.Model):
    name = models.CharField(max_length=150)
    slug = models.SlugField(
        max_length=120,
        unique=True,
        # The API finds products by ID or slug, so a slug must not look like an ID.
        validators=[RegexValidator(r"\D", "Use at least one letter in the slug")],
    )
    sku = models.CharField("SKU", max_length=40, unique=True)
    brand = models.CharField(max_length=100)
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    pack_size = models.CharField(max_length=60, help_text='For example "20 tablets" or "200 ml".')
    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(Decimal("0.01"))])
    discount_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.01"))],
        help_text="What customers pay during an offer. Leave empty for no offer.",
    )
    stock_quantity = models.PositiveIntegerField("stock", default=0)
    product_image = models.ImageField(
        "main image",
        upload_to=RandomName("products"),
        validators=[validate_image],
        help_text="Square images look best.",
    )
    summary = models.CharField(max_length=255)
    description = models.TextField()
    highlights = models.JSONField(
        default=list, blank=True, validators=[validate_highlights], help_text='["First point", "Second point"]'
    )
    details = models.JSONField(
        default=list, blank=True, validators=[validate_details], help_text='[{"label": "Form", "value": "Tablet"}]'
    )
    directions = models.TextField()
    safety = models.TextField("safety information")
    requires_prescription = models.BooleanField(
        default=False, help_text="Can only be ordered with a prescription approved by a pharmacist."
    )
    is_featured = models.BooleanField("featured", default=False)
    is_best_seller = models.BooleanField("best seller", default=False)
    is_active = models.BooleanField("active", default=True, help_text="Untick to hide from the shop without deleting.")
    # Calculated from reviews. See reviews/signals.py.
    rating_average = models.DecimalField(max_digits=2, decimal_places=1, default=0, editable=False)
    review_count = models.PositiveIntegerField(default=0, editable=False)
    created_at = models.DateTimeField("added", default=timezone.now, editable=False)
    updated_at = models.DateTimeField(auto_now=True)

    objects = ProductQuerySet.as_manager()

    class Meta:
        ordering = ["name"]
        permissions = [("adjust_stock", "Can add and remove stock")]
        indexes = [
            models.Index(fields=["is_active", "is_featured"]),
            models.Index(fields=["is_active", "is_best_seller"]),
            models.Index(fields=["-created_at"]),
        ]
        constraints = [
            models.CheckConstraint(condition=models.Q(price__gt=0), name="product_price_positive"),
            models.CheckConstraint(
                condition=models.Q(discount_price__isnull=True)
                | models.Q(discount_price__gt=0, discount_price__lt=models.F("price")),
                name="product_discount_below_price",
                violation_error_message="The discount price must be below the price.",
            ),
            models.CheckConstraint(condition=models.Q(stock_quantity__gte=0), name="product_stock_not_negative"),
        ]

    def __str__(self):
        return f"{self.name} ({self.sku})"

    @property
    def current_price(self):
        """The price customers pay."""
        return self.price if self.discount_price is None else self.discount_price

    @property
    def is_public(self):
        return self.is_active and self.category.is_active


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="additional_images")
    image = models.ImageField(upload_to=RandomName("products"), validators=[validate_image])
    alt = models.CharField("image description", max_length=255, help_text="Read aloud by screen readers.")
    position = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["position", "id"]
        verbose_name = "additional image"

    def __str__(self):
        return self.alt
