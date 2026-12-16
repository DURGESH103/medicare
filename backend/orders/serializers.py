from rest_framework import serializers

from core.serializers import MediaField
from core.validators import validate_phone, validate_postal_code

from .models import Order, OrderItem, OrderStatusChange
from .payments import METHODS


class DeliveryAddressSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=20, validators=[validate_phone])
    email = serializers.EmailField(max_length=254)
    line1 = serializers.CharField(max_length=200)
    line2 = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")
    city = serializers.CharField(max_length=80)
    region = serializers.CharField(max_length=80)
    postal_code = serializers.CharField(max_length=12, validators=[validate_postal_code])


class CheckoutSerializer(serializers.Serializer):
    """There is nowhere to send prices: the order is built from the saved cart."""

    delivery_address = DeliveryAddressSerializer()
    payment_method = serializers.ChoiceField(choices=[(m.id, m.label) for m in METHODS.values()], default="cod")
    expected_total = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        help_text="The total the customer saw. Only used to stop the order if the real total is different.",
    )


class OrderItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(read_only=True)
    product_slug = serializers.CharField(source="product.slug", read_only=True)
    product_image = MediaField(source="product.product_image", read_only=True)
    can_review = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = [
            "id", "product_id", "product_slug", "product_name", "product_image", "quantity", "unit_price",
            "total_price", "can_review",
        ]

    def get_can_review(self, item) -> bool:
        return item.order.order_status == Order.Status.DELIVERED and not getattr(item, "reviewed", False)


class TrackingSerializer(serializers.ModelSerializer):
    """Leaves out which member of staff made the change."""

    class Meta:
        model = OrderStatusChange
        fields = ["status", "note", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    delivery_address = DeliveryAddressSerializer(read_only=True)
    history = TrackingSerializer(many=True, read_only=True)
    can_cancel = serializers.BooleanField(read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "order_number", "order_status", "payment_method", "payment_status", "subtotal", "delivery_fee",
            "total_amount", "delivery_address", "items", "history", "can_cancel", "created_at",
        ]
