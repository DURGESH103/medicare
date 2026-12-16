from rest_framework import serializers

from products.serializers import ProductSummarySerializer


class Money(serializers.DecimalField):
    def __init__(self, **kwargs):
        super().__init__(max_digits=12, decimal_places=2, **kwargs)


class CartItemSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    product = ProductSummarySerializer()
    quantity = serializers.IntegerField()
    max_quantity = serializers.IntegerField()
    unit_price = Money()
    line_total = Money()


class DeliveryRulesSerializer(serializers.Serializer):
    fee = Money()
    free_above = Money()


class CartSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    items = CartItemSerializer(many=True)
    item_count = serializers.IntegerField()
    subtotal = Money()
    delivery_fee = Money()
    total = Money()
    delivery = DeliveryRulesSerializer()


class AddToCartSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=1000, default=1)


class QuantitySerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1, max_value=1000)


class ProductIdSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
