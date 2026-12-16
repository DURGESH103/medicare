from django.db.models import Avg, Count
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from products.models import Product

from .models import Review


@receiver([post_save, post_delete], sender=Review)
def update_product_rating(instance, **kwargs):
    result = Review.objects.filter(product_id=instance.product_id, is_visible=True).aggregate(average=Avg("rating"), count=Count("id"))
    Product.objects.filter(pk=instance.product_id).update(
        rating_average=round(result["average"] or 0, 1), review_count=result["count"]
    )
