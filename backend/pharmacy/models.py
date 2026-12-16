from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q, Sum
from django.utils import timezone

from core.files import RandomName, private_storage
from core.references import new_reference
from core.validators import validate_image, validate_phone
from products.models import Product


def validate_opening_hours(value):
    if any(": " not in line for line in value.splitlines() if line.strip()):
        raise ValidationError("Write each line as days, a colon and a space, then the time")


class PharmacySettings(models.Model):
    """Details of the pharmacy. There is only ever one row."""

    pharmacy_name = models.CharField(max_length=100, default="MediCare")
    logo = models.ImageField(upload_to=RandomName("pharmacy"), blank=True, validators=[validate_image])
    phone = models.CharField(max_length=30)
    email = models.EmailField()
    address_line1 = models.CharField(max_length=150)
    address_line2 = models.CharField(max_length=150, blank=True)
    city = models.CharField(max_length=80)
    region = models.CharField("state", max_length=80)
    postal_code = models.CharField("PIN code", max_length=12)
    country = models.CharField(max_length=60, default="India")
    opening_hours = models.TextField(
        validators=[validate_opening_hours], help_text='One line each, like "Monday to Saturday: 8:00 am – 10:00 pm".'
    )
    delivery_information = models.CharField(
        "delivery time", max_length=100, default="2–4 working days", help_text='Shown after "Delivered in".'
    )
    delivery_fee = models.DecimalField(
        max_digits=8, decimal_places=2, default=Decimal("49"), validators=[MinValueValidator(0)]
    )
    free_delivery_above = models.DecimalField(
        "free delivery from", max_digits=8, decimal_places=2, default=Decimal("499"), validators=[MinValueValidator(0)]
    )
    instagram_url = models.URLField("Instagram", blank=True)
    facebook_url = models.URLField("Facebook", blank=True)
    x_url = models.URLField("X", blank=True)
    youtube_url = models.URLField("YouTube", blank=True)
    linkedin_url = models.URLField("LinkedIn", blank=True)

    SOCIAL_PLATFORMS = ("instagram", "facebook", "x", "youtube", "linkedin")
    # Sample values used until the settings are saved in the admin.
    DEFAULTS = {
        "phone": "+91 00000 00000",
        "email": "care@example.com",
        "address_line1": "12 Sample Market Road",
        "address_line2": "Ground Floor",
        "city": "New Delhi",
        "region": "Delhi",
        "postal_code": "110001",
        "opening_hours": "Monday to Saturday: 8:00 am – 10:00 pm\nSunday: 9:00 am – 8:00 pm",
        "instagram_url": "https://www.instagram.com/",
        "facebook_url": "https://www.facebook.com/",
        "x_url": "https://x.com/",
        "youtube_url": "https://www.youtube.com/",
    }

    class Meta:
        verbose_name = verbose_name_plural = "pharmacy settings"

    def __str__(self):
        return self.pharmacy_name

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        return cls.objects.get_or_create(pk=1, defaults=cls.DEFAULTS)[0]

    def fee_for(self, subtotal):
        return Decimal("0.00") if subtotal >= self.free_delivery_above else self.delivery_fee


class PrescriptionQuerySet(models.QuerySet):
    def with_ordered_quantity(self):
        """Adds how many packs of each approval are used by orders that still stand. Newest first."""
        # The total makes Django drop the model's own ordering, so it is repeated here.
        return self.order_by("-created_at", "-id").annotate(
            ordered_quantity=Sum(
                "order_items__quantity", filter=~Q(order_items__order__order_status="cancelled"), default=0
            )
        )


def default_valid_until():
    return timezone.localdate() + timedelta(days=settings.PRESCRIPTION_VALID_DAYS)


def prescription_reference():
    return new_reference("RX")


class Prescription(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Waiting for review"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    reference = models.CharField(max_length=20, unique=True, default=prescription_reference, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="prescriptions", verbose_name="customer"
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="+",
        limit_choices_to={"requires_prescription": True},
        verbose_name="medicine",
        help_text="The medicine this approval allows the customer to order.",
    )
    patient_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, validators=[validate_phone])
    notes = models.TextField("customer's notes", max_length=1000, blank=True)
    file = models.FileField(upload_to=RandomName("prescriptions"), storage=private_storage)
    file_name = models.CharField("original file name", max_length=150)
    status = models.CharField(max_length=10, choices=Status, default=Status.PENDING)
    approved_quantity = models.PositiveSmallIntegerField(
        "packs allowed",
        default=1,
        validators=[MinValueValidator(1)],
        help_text="Total packs the customer may order with this prescription.",
    )
    valid_until = models.DateField(default=default_valid_until)
    reviewer_note = models.CharField(
        "message to the customer", max_length=300, blank=True, help_text="Required when rejecting."
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="+", editable=False
    )
    reviewed_at = models.DateTimeField(null=True, blank=True, editable=False)
    created_at = models.DateTimeField("received", default=timezone.now, editable=False)

    objects = PrescriptionQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at", "-id"]
        permissions = [("review_prescription", "Can approve or reject prescriptions")]
        indexes = [
            models.Index(fields=["user", "product", "status"]),
            models.Index(fields=["status", "created_at"]),
        ]

    def __str__(self):
        return self.reference

    def clean(self):
        if self.status == self.Status.APPROVED:
            if not self.product:
                raise ValidationError({"product": "Choose the medicine this prescription is for"})
            if not self.product.requires_prescription:
                raise ValidationError({"product": "This medicine does not need a prescription"})
            if self.valid_until and self.valid_until < timezone.localdate():
                raise ValidationError({"valid_until": "Choose today or a later date"})
        if self.status == self.Status.REJECTED and not self.reviewer_note:
            raise ValidationError({"reviewer_note": "Tell the customer why"})
        if self.pk and self.order_items.exclude(product=self.product_id).exists():
            raise ValidationError({"product": "The customer already ordered with this approval, so the medicine cannot change"})

    def record_review(self, user):
        """Saves a decision together with who made it and when."""
        self.reviewed_by = user
        self.reviewed_at = timezone.now()
        self.save()
        self.history.create(
            status=self.status, note=self.reviewer_note, changed_by=user, created_at=self.reviewed_at
        )


class PrescriptionStatusChange(models.Model):
    """Every decision about a prescription. Rows are only ever added."""

    prescription = models.ForeignKey(Prescription, on_delete=models.CASCADE, related_name="history")
    status = models.CharField(max_length=10, choices=Prescription.Status)
    note = models.CharField(max_length=300, blank=True)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="+"
    )
    created_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"{self.prescription}: {self.get_status_display()}"


def validate_sections(value):
    def valid(section):
        return (
            isinstance(section, dict)
            and isinstance(section.get("heading"), str)
            and all(
                isinstance(items, list) and all(isinstance(item, str) for item in items)
                for items in (section.get("paragraphs"), section.get("points", []))
            )
        )

    if not isinstance(value, list) or not all(valid(section) for section in value):
        raise ValidationError('Enter a list like [{"heading": "...", "paragraphs": ["..."], "points": ["..."]}]')


class Article(models.Model):
    slug = models.SlugField(max_length=120, unique=True)
    title = models.CharField(max_length=200)
    excerpt = models.CharField(max_length=300)
    topic = models.CharField(max_length=60)
    image = models.ImageField(upload_to=RandomName("articles"), validators=[validate_image])
    image_alt = models.CharField("image description", max_length=255)
    reading_minutes = models.PositiveSmallIntegerField(default=3)
    sections = models.JSONField(
        default=list,
        validators=[validate_sections],
        help_text='[{"heading": "...", "paragraphs": ["..."], "points": ["..."]}]. Points are optional.',
    )
    is_published = models.BooleanField(
        "published", default=False, help_text="Publish only after a qualified professional has reviewed it."
    )
    position = models.PositiveSmallIntegerField(default=0, help_text="Lower numbers are shown first.")

    class Meta:
        ordering = ["position", "id"]

    def __str__(self):
        return self.title


class ContactMessage(models.Model):
    name = models.CharField(max_length=150)
    email = models.EmailField()
    topic = models.CharField(max_length=100)
    message = models.TextField(max_length=4000)
    is_resolved = models.BooleanField("resolved", default=False)
    created_at = models.DateTimeField("received", default=timezone.now, editable=False)

    class Meta:
        ordering = ["is_resolved", "-created_at"]

    def __str__(self):
        return f"{self.topic}, from {self.name}"


class NewsletterSubscriber(models.Model):
    email = models.EmailField(unique=True)
    created_at = models.DateTimeField("joined", default=timezone.now, editable=False)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.email
