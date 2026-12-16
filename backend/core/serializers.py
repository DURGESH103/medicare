from rest_framework import serializers


class MediaField(serializers.ImageField):
    """Returns `/media/...`, or a full URL when files live on another host."""

    def to_representation(self, value):
        return value.url if value else None
