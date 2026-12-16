from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone

from core.files import RandomName
from core.validators import validate_image, validate_phone, validate_postal_code


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError("An email address is required")
        user = self.model(email=email.strip().lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        return self.create_user(email, password, **{**extra, "is_staff": True, "is_superuser": True})

    def get_by_natural_key(self, email):
        return self.get(email=email.strip().lower())


class User(AbstractBaseUser, PermissionsMixin):
    """Customers and staff. Everyone signs in with an email address."""

    full_name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True, validators=[validate_phone])
    profile_image = models.ImageField(upload_to=RandomName("profiles"), blank=True, validators=[validate_image])
    is_active = models.BooleanField(default=True, help_text="Untick to block sign-in without deleting the account.")
    is_staff = models.BooleanField("staff", default=False, help_text="Can open this admin site.")
    created_at = models.DateTimeField("joined", default=timezone.now, editable=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    objects = UserManager()

    class Meta:
        ordering = ["-created_at"]
        # Changing any account at all would let staff promote themselves, so they get this instead.
        permissions = [("manage_customers", "Can block and unblock customer accounts")]

    def __str__(self):
        return self.email

    def clean(self):
        super().clean()
        self.email = self.email.strip().lower()

    def get_full_name(self):
        return self.full_name

    def get_short_name(self):
        return self.full_name


class Address(models.Model):
    """A delivery address the customer saved. Orders keep their own copy."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="addresses")
    label = models.CharField(max_length=40, blank=True, help_text='For example "Home".')
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, validators=[validate_phone])
    line1 = models.CharField(max_length=200)
    line2 = models.CharField(max_length=200, blank=True)
    city = models.CharField(max_length=80)
    region = models.CharField("state", max_length=80)
    postal_code = models.CharField("PIN code", max_length=12, validators=[validate_postal_code])
    is_default = models.BooleanField("default", default=False)
    created_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        ordering = ["-is_default", "-created_at", "-id"]
        verbose_name_plural = "addresses"

    def __str__(self):
        return f"{self.full_name}, {self.city}"
