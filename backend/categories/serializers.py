from rest_framework import serializers

from core.serializers import MediaField

from .models import Category


class CategorySerializer(serializers.ModelSerializer):
    image = MediaField(read_only=True)
    product_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image", "image_alt", "product_count"]
