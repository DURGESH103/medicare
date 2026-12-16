from pathlib import PurePath

from django.utils import timezone
from rest_framework import serializers

from core.serializers import MediaField
from core.validators import prescription_extension
from products.models import Product

from .models import Article, ContactMessage, NewsletterSubscriber, PharmacySettings, Prescription


class PharmacyAddressSerializer(serializers.Serializer):
    line1 = serializers.CharField(source="address_line1")
    line2 = serializers.CharField(source="address_line2")
    city = serializers.CharField()
    region = serializers.CharField()
    postal_code = serializers.CharField()
    country = serializers.CharField()


class OpeningHoursSerializer(serializers.Serializer):
    days = serializers.CharField()
    time = serializers.CharField()


class DeliverySerializer(serializers.Serializer):
    information = serializers.CharField(source="delivery_information")
    fee = serializers.DecimalField(source="delivery_fee", max_digits=8, decimal_places=2)
    free_above = serializers.DecimalField(source="free_delivery_above", max_digits=8, decimal_places=2)


class SocialLinkSerializer(serializers.Serializer):
    platform = serializers.CharField()
    url = serializers.URLField()


class PharmacySettingsSerializer(serializers.ModelSerializer):
    logo = MediaField(read_only=True)
    address = PharmacyAddressSerializer(source="*")
    opening_hours = serializers.SerializerMethodField()
    delivery = DeliverySerializer(source="*")
    social_links = serializers.SerializerMethodField()

    class Meta:
        model = PharmacySettings
        fields = ["pharmacy_name", "logo", "phone", "email", "address", "opening_hours", "delivery", "social_links"]

    def get_opening_hours(self, settings) -> OpeningHoursSerializer(many=True):
        lines = (line.partition(": ") for line in settings.opening_hours.splitlines() if line.strip())
        return [{"days": days.strip(), "time": time.strip()} for days, _, time in lines]

    def get_social_links(self, settings) -> SocialLinkSerializer(many=True):
        links = ((platform, getattr(settings, f"{platform}_url")) for platform in settings.SOCIAL_PLATFORMS)
        return [{"platform": platform, "url": url} for platform, url in links if url]


class PrescriptionSerializer(serializers.ModelSerializer):
    product_slug = serializers.SlugRelatedField(
        source="product",
        slug_field="slug",
        queryset=Product.objects.public().filter(requires_prescription=True),
        required=False,
        allow_null=True,
        help_text="Leave empty when the medicine is not in the shop.",
    )
    product_name = serializers.SerializerMethodField()
    file = serializers.FileField(write_only=True, help_text="JPG, PNG or PDF, up to 5 MB")
    remaining_quantity = serializers.SerializerMethodField()

    class Meta:
        model = Prescription
        fields = [
            "id", "reference", "status", "product_slug", "product_name", "patient_name", "phone", "notes", "file",
            "file_name", "reviewer_note", "valid_until", "remaining_quantity", "created_at",
        ]
        read_only_fields = ["reference", "status", "file_name", "reviewer_note", "valid_until", "created_at"]

    def validate_file(self, file):
        extension = prescription_extension(file)
        self.context["file_name"] = PurePath(file.name).name[:150]
        file.name = f"prescription{extension}"
        return file

    def create(self, data):
        return super().create({**data, "file_name": self.context["file_name"]})

    def get_product_name(self, prescription) -> str:
        return prescription.product.name if prescription.product else "Other medicine"

    def get_remaining_quantity(self, prescription) -> int:
        """Packs the customer can still order. Zero unless approved and in date."""
        if prescription.status != Prescription.Status.APPROVED or prescription.valid_until < timezone.localdate():
            return 0
        return max(prescription.approved_quantity - prescription.ordered_quantity, 0)


class ArticleSerializer(serializers.ModelSerializer):
    image = MediaField(read_only=True)

    class Meta:
        model = Article
        fields = ["id", "slug", "title", "excerpt", "topic", "image", "image_alt", "reading_minutes", "sections"]


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["name", "email", "topic", "message"]


class NewsletterSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)

    def create(self, data):
        # Says the same thing whether or not the address was already on the list.
        return NewsletterSubscriber.objects.get_or_create(email=data["email"].lower())[0]
