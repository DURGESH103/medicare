from django.db import models

from core.files import RandomName
from core.validators import validate_image


class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(unique=True)
    description = models.CharField(max_length=255)
    image = models.ImageField(upload_to=RandomName("categories"), validators=[validate_image])
    image_alt = models.CharField("image description", max_length=255, help_text="Read aloud by screen readers.")
    position = models.PositiveSmallIntegerField(default=0, help_text="Lower numbers are shown first.")
    is_active = models.BooleanField("active", default=True, help_text="Untick to hide the category and its products.")

    class Meta:
        ordering = ["position", "name"]
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name
