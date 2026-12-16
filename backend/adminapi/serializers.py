from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.text import slugify
from rest_framework import serializers

from accounts.serializers import AddressSerializer
from categories.models import Category
from core.serializers import MediaField
from core.validators import validate_image
from orders.models import Order, OrderStatusChange, Refund
from orders.payments import label_for
from orders.serializers import DeliveryAddressSerializer, OrderItemSerializer
from orders.services import next_statuses, refundable_amount
from pharmacy.models import (
    Article,
    ContactMessage,
    NewsletterSubscriber,
    PharmacySettings,
    Prescription,
    PrescriptionStatusChange,
)
from products.models import Product, ProductImage
from reviews.models import Review

from .modules import LEVELS, MODULES, access_from, names_of, permissions_for

User = get_user_model()


def check_new_password(password, user, field):
    """Reports a weak password beside the field it was typed in."""
    try:
        validate_password(password, user)
    except DjangoValidationError as error:
        raise serializers.ValidationError({field: error.messages}) from None


class PersonSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "full_name", "email", "phone"]


class ChangedByField(serializers.CharField):
    """The name of the person who made a change. Empty for automatic ones."""

    def __init__(self, **kwargs):
        super().__init__(**{"read_only": True, "source": "changed_by.full_name", "default": "", **kwargs})


# Orders and payments


class OrderHistorySerializer(serializers.ModelSerializer):
    changed_by = ChangedByField()

    class Meta:
        model = OrderStatusChange
        fields = ["id", "status", "note", "changed_by", "created_at"]


class RefundSerializer(serializers.ModelSerializer):
    created_by = serializers.CharField(source="created_by.full_name", read_only=True)

    class Meta:
        model = Refund
        fields = ["id", "amount", "reason", "reference", "created_by", "created_at"]


class OrderRowSerializer(serializers.ModelSerializer):
    customer = PersonSerializer(source="user", read_only=True)
    item_count = serializers.IntegerField(read_only=True)
    payment_method = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id", "order_number", "customer", "item_count", "order_status", "payment_status", "payment_method",
            "total_amount", "created_at",
        ]

    def get_payment_method(self, order) -> str:
        return label_for(order.payment_method)


class AdminOrderItemSerializer(OrderItemSerializer):
    can_review = None  # only means something to the customer
    prescription = serializers.CharField(source="prescription.reference", default="", read_only=True)

    class Meta(OrderItemSerializer.Meta):
        fields = [*[name for name in OrderItemSerializer.Meta.fields if name != "can_review"], "prescription"]


class OrderDetailSerializer(OrderRowSerializer):
    items = AdminOrderItemSerializer(many=True, read_only=True)
    delivery_address = DeliveryAddressSerializer(read_only=True)
    history = OrderHistorySerializer(many=True, read_only=True)
    next_statuses = serializers.SerializerMethodField()

    class Meta(OrderRowSerializer.Meta):
        fields = [
            *OrderRowSerializer.Meta.fields, "subtotal", "delivery_fee", "delivery_address", "items", "history",
            "next_statuses",
        ]

    def get_next_statuses(self, order) -> list[str]:
        return next_statuses(order)


class OrderStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
    note = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")


class PaymentSerializer(OrderRowSerializer):
    item_count = None
    refunds = RefundSerializer(many=True, read_only=True)
    refundable = serializers.SerializerMethodField()

    class Meta(OrderRowSerializer.Meta):
        fields = [
            "id", "order_number", "customer", "order_status", "payment_status", "payment_method", "total_amount",
            "payment_reference", "refunds", "refundable", "created_at",
        ]

    def get_refundable(self, order) -> float:
        return refundable_amount(order)


class MarkPaidSerializer(serializers.Serializer):
    reference = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")


class RefundInputSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=12, decimal_places=2)
    reason = serializers.CharField(max_length=300)
    reference = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")


# Catalogue


def unique_slug(model, text):
    base = slugify(text)[:100] or "item"
    if base.isdecimal():  # the shop would read it as an ID
        base = f"item-{base}"
    slug, number = base[:45] if model is Category else base, 2
    base = slug
    while model.objects.filter(slug=slug).exists():
        slug, number = f"{base}-{number}", number + 1
    return slug


class PartialSaveMixin:
    """Writes only what was sent, so stock sold meanwhile is never overwritten."""

    def update(self, instance, data):
        for name, value in data.items():
            setattr(instance, name, value)
        stamps = [field.name for field in instance._meta.concrete_fields if getattr(field, "auto_now", False)]
        instance.save(update_fields=[*data, *stamps])
        return instance


class AdminCategorySerializer(PartialSaveMixin, serializers.ModelSerializer):
    image = MediaField(validators=[validate_image])
    product_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image", "image_alt", "position", "is_active", "product_count"]
        read_only_fields = ["slug"]

    def create(self, data):
        return super().create({**data, "slug": unique_slug(Category, data["name"])})


class AdminProductImageSerializer(serializers.ModelSerializer):
    image = MediaField(validators=[validate_image])

    class Meta:
        model = ProductImage
        fields = ["id", "image", "alt"]


class ProductRowSerializer(serializers.ModelSerializer):
    product_image = MediaField(read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    stock_level = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "sku", "brand", "pack_size", "category", "category_name", "price", "discount_price",
            "product_image", "stock_quantity", "stock_level", "requires_prescription", "is_active",
        ]

    def get_stock_level(self, product) -> str:
        if product.stock_quantity == 0:
            return "out"
        return "low" if product.stock_quantity <= settings.LOW_STOCK_LEVEL else "ok"


class ProductEditSerializer(PartialSaveMixin, ProductRowSerializer):
    product_image = MediaField(validators=[validate_image])
    additional_images = AdminProductImageSerializer(many=True, read_only=True)

    class Meta(ProductRowSerializer.Meta):
        fields = [
            *ProductRowSerializer.Meta.fields, "summary", "description", "highlights", "details", "directions",
            "safety", "is_featured", "is_best_seller", "additional_images", "rating_average", "review_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["slug", "rating_average", "review_count", "created_at", "updated_at"]

    def get_fields(self):
        fields = super().get_fields()
        if isinstance(self.instance, Product):  # afterwards stock only changes by adding or removing units
            fields["stock_quantity"].read_only = True
        return fields

    def validate(self, data):
        def value(name):
            return data.get(name, getattr(self.instance, name, None))

        price, discount = value("price"), value("discount_price")
        if discount is not None and price is not None and discount >= price:
            raise serializers.ValidationError({"discount_price": "The offer price must be below the normal price."})
        return data

    def create(self, data):
        return super().create({**data, "slug": unique_slug(Product, data["name"])})


class StockSerializer(serializers.Serializer):
    change = serializers.IntegerField(
        min_value=-1_000_000, max_value=1_000_000, help_text="Units to add. Negative numbers remove stock."
    )

    def validate_change(self, value):
        if value == 0:
            raise serializers.ValidationError("Enter how many units to add or remove.")
        return value


# People


class CustomerRowSerializer(serializers.ModelSerializer):
    order_count = serializers.IntegerField(read_only=True)
    total_spent = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "full_name", "email", "phone", "is_active", "order_count", "total_spent", "created_at", "last_login",
        ]
        # Blocking is the only change staff can make to a customer's account.
        read_only_fields = ["full_name", "email", "phone", "created_at", "last_login"]


class CustomerDetailSerializer(CustomerRowSerializer):
    addresses = AddressSerializer(many=True, read_only=True)

    class Meta(CustomerRowSerializer.Meta):
        fields = [*CustomerRowSerializer.Meta.fields, "addresses"]


class RoleSerializer(serializers.ModelSerializer):
    access = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = ["id", "name", "access"]

    def get_access(self, group) -> dict[str, str]:
        return access_from(names_of(group.permissions.all()))


class ExtraAccessField(serializers.DictField):
    """Access given to one person on top of their roles, like {"orders": "manage"}."""

    child = serializers.ChoiceField(choices=LEVELS)

    def get_attribute(self, user):
        return access_from(names_of(user.user_permissions.all()))

    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        if unknown := set(value) - set(MODULES):
            raise serializers.ValidationError(f"Unknown module: {sorted(unknown)[0]}")
        return value


class StaffSerializer(serializers.ModelSerializer):
    """For superusers only."""

    roles = serializers.PrimaryKeyRelatedField(source="groups", many=True, queryset=Group.objects.all(), required=False)
    extra_access = ExtraAccessField(required=False)
    access = serializers.SerializerMethodField()
    password = serializers.CharField(write_only=True, max_length=128, trim_whitespace=False, required=False)

    class Meta:
        model = User
        fields = [
            "id", "full_name", "email", "phone", "is_active", "is_superuser", "roles", "extra_access", "access",
            "password", "created_at", "last_login",
        ]
        read_only_fields = ["created_at", "last_login"]

    def get_access(self, user) -> dict[str, str]:
        return access_from(user.get_all_permissions())

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email=value).exclude(pk=getattr(self.instance, "pk", None)).exists():
            raise serializers.ValidationError("An account with this email already exists. Use another address.")
        return value

    def validate(self, data):
        me = self.context["request"].user
        if self.instance == me and (data.get("is_active") is False or data.get("is_superuser") is False):
            raise serializers.ValidationError("You cannot block yourself or remove your own superuser access.")
        if self.instance is None and not data.get("password"):
            raise serializers.ValidationError({"password": "Choose a password for this account."})
        if data.get("password"):
            email = data.get("email") or self.instance.email
            person = User(email=email, full_name=data.get("full_name") or self.instance.full_name)
            check_new_password(data["password"], person, "password")
        return data

    @staticmethod
    def save_access(user, groups, extra):
        if groups is not None:
            user.groups.set(groups)
        if extra is not None:
            # Permissions given elsewhere, for things the dashboard does not cover, are kept.
            managed = {name for _, view, manage in MODULES.values() for name in view | manage}
            given = user.user_permissions.select_related("content_type")
            others = [item for item in given if not names_of([item]) & managed]
            user.user_permissions.set([*others, *permissions_for(extra)])

    def create(self, data):
        groups, extra = data.pop("groups", []), data.pop("extra_access", {})
        user = User.objects.create_user(data.pop("email"), data.pop("password"), **{**data, "is_staff": True})
        self.save_access(user, groups, extra)
        return user

    def update(self, user, data):
        groups, extra, password = data.pop("groups", None), data.pop("extra_access", None), data.pop("password", None)
        for name, value in data.items():
            setattr(user, name, value)
        if password:
            user.set_password(password)
        user.save()
        self.save_access(user, groups, extra)
        return User.objects.get(pk=user.pk)  # drops the cached permissions


# Prescriptions


class PrescriptionHistorySerializer(serializers.ModelSerializer):
    changed_by = ChangedByField()

    class Meta:
        model = PrescriptionStatusChange
        fields = ["id", "status", "note", "changed_by", "created_at"]


class PrescriptionRowSerializer(serializers.ModelSerializer):
    customer = PersonSerializer(source="user", read_only=True)
    product_name = serializers.SerializerMethodField()

    class Meta:
        model = Prescription
        fields = ["id", "reference", "status", "patient_name", "customer", "product", "product_name", "created_at"]

    def get_product_name(self, prescription) -> str:
        return prescription.product.name if prescription.product else "Other medicine"


class PrescriptionDetailSerializer(PrescriptionRowSerializer):
    history = PrescriptionHistorySerializer(many=True, read_only=True)
    is_pdf = serializers.SerializerMethodField()
    ordered_quantity = serializers.IntegerField(read_only=True)

    class Meta(PrescriptionRowSerializer.Meta):
        fields = [
            *PrescriptionRowSerializer.Meta.fields, "phone", "notes", "file_name", "is_pdf", "approved_quantity",
            "ordered_quantity", "valid_until", "reviewer_note", "history",
        ]

    def get_is_pdf(self, prescription) -> bool:
        return prescription.file.name.endswith(".pdf")


DECISIONS = [("approved", "Approved"), ("rejected", "Rejected")]


class PrescriptionReviewSerializer(serializers.ModelSerializer):
    status = serializers.ChoiceField(choices=DECISIONS)

    class Meta:
        model = Prescription
        fields = ["status", "product", "approved_quantity", "valid_until", "reviewer_note"]


# Content


class AdminReviewSerializer(serializers.ModelSerializer):
    customer = PersonSerializer(source="user", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = Review
        fields = ["id", "product", "product_name", "customer", "rating", "comment", "is_visible", "created_at"]
        read_only_fields = ["product", "rating", "comment", "created_at"]


class AdminArticleSerializer(PartialSaveMixin, serializers.ModelSerializer):
    image = MediaField(validators=[validate_image])

    class Meta:
        model = Article
        fields = [
            "id", "slug", "title", "excerpt", "topic", "image", "image_alt", "reading_minutes", "sections",
            "is_published", "position",
        ]
        read_only_fields = ["slug"]

    def create(self, data):
        return super().create({**data, "slug": unique_slug(Article, data["title"])})


class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["id", "name", "email", "topic", "message", "is_resolved", "created_at"]
        read_only_fields = ["name", "email", "topic", "message", "created_at"]


class SubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscriber
        fields = ["id", "email", "created_at"]


class SettingsSerializer(serializers.ModelSerializer):
    logo = MediaField(required=False, allow_null=True, validators=[validate_image])

    class Meta:
        model = PharmacySettings
        exclude = ["id"]
