from django.urls import path

from .views import ProductReviewsView

urlpatterns = [path("<int:id>/reviews/", ProductReviewsView.as_view(), name="product-reviews")]
