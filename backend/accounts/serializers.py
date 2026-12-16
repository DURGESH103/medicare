from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.db import IntegrityError
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers

from core.serializers import MediaField

from .models import Address

User = get_user_model()
DUPLICATE_EMAIL = "An account with this email already exists. Try signing in."


class ProfileSerializer(serializers.ModelSerializer):
    profile_image = MediaField(required=False, allow_null=True, validators=User.profile_image.field.validators)

    class Meta:
        model = User
        fields = ["id", "full_name", "email", "phone", "profile_image", "created_at"]
        read_only_fields = ["email", "created_at"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, max_length=128, trim_whitespace=False)
    email = serializers.EmailField(max_length=254)

    class Meta:
        model = User
        fields = ["full_name", "email", "phone", "password"]

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(DUPLICATE_EMAIL)
        return value

    def validate(self, data):
        details = {key: value for key, value in data.items() if key != "password"}
        validate_password(data["password"], User(**details))
        return data

    def create(self, data):
        try:
            return User.objects.create_user(**data)
        except IntegrityError:  # two sign-ups at the same moment
            raise serializers.ValidationError({"email": DUPLICATE_EMAIL}) from None


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(max_length=128, trim_whitespace=False)


class PasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(max_length=128, trim_whitespace=False)

    def validate(self, data):
        try:
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(data["uid"])), is_active=True)
        except (User.DoesNotExist, ValueError, OverflowError):
            user = None
        if not user or not default_token_generator.check_token(user, data["token"]):
            raise serializers.ValidationError("This link has expired or was already used. Please ask for a new one.")
        validate_password(data["password"], user)
        return {"user": user, "password": data["password"]}


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            "id", "label", "full_name", "phone", "line1", "line2", "city", "region", "postal_code", "is_default",
        ]
