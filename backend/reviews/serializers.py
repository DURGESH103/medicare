from rest_framework import serializers

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ["id", "author", "rating", "comment", "created_at"]

    def get_author(self, review) -> str:
        """First name only, because reviews are public."""
        return review.user.full_name.split(" ")[0]
