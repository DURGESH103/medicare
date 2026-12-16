from rest_framework import serializers

from categories.models import Category
from core.serializers import MediaField

from .models import Product, ProductImage


class ProductCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]


class ProductImageSerializer(serializers.ModelSerializer):
    image = MediaField(read_only=True)

    class Meta:
        model = ProductImage
        fields = ["id", "image", "alt"]


class ProductSummarySerializer(serializers.ModelSerializer):
    """What carts and wishlists need."""

    product_image = MediaField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "brand", "pack_size", "price", "discount_price", "product_image",
            "stock_quantity", "requires_prescription",
        ]


class ProductSerializer(ProductSummarySerializer):
    category = ProductCategorySerializer(read_only=True)
    additional_images = ProductImageSerializer(many=True, read_only=True)

    class Meta(ProductSummarySerializer.Meta):
        fields = [
            *ProductSummarySerializer.Meta.fields,
            "sku", "category", "additional_images", "summary", "description", "highlights", "details",
            "directions", "safety", "rating_average", "review_count", "is_featured", "is_best_seller",
            "created_at", "updated_at",
        ]
