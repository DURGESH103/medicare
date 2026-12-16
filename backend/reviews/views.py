from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.generics import ListCreateAPIView
from rest_framework.permissions import IsAuthenticatedOrReadOnly

from orders.models import Order, OrderItem
from products.models import Product

from .models import Review
from .serializers import ReviewSerializer


class ProductReviewsView(ListCreateAPIView):
    """Anyone can read reviews. Customers can write one per product, once it was delivered to them."""

    permission_classes = [IsAuthenticatedOrReadOnly]
    serializer_class = ReviewSerializer
    filter_backends = []
    throttle_scope = "review"
    queryset = Review.objects.filter(is_visible=True).select_related("user")

    def get_throttles(self):
        return super().get_throttles() if self.request.method == "POST" else []

    def get_queryset(self):
        return super().get_queryset().filter(product_id=self.kwargs["id"], product__is_active=True)

    def perform_create(self, serializer):
        product = get_object_or_404(Product.objects.public(), pk=self.kwargs["id"])
        user = self.request.user
        if not OrderItem.objects.filter(
            product=product, order__user=user, order__order_status=Order.Status.DELIVERED
        ).exists():
            raise PermissionDenied("You can review a product after it has been delivered to you.")
        try:
            with transaction.atomic():
                serializer.save(user=user, product=product)
        except IntegrityError:
            raise ValidationError("You have already reviewed this product.") from None
