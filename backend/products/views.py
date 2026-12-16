from django.http import Http404
from django.shortcuts import get_object_or_404
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny

from .filters import ProductFilter
from .models import Product
from .serializers import ProductSerializer


class ProductListView(ListAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = ProductSerializer
    filterset_class = ProductFilter
    queryset = (
        Product.objects.public()
        .with_final_price()
        .select_related("category")
        .prefetch_related("additional_images")
        .order_by("id")
    )


class ProductSearchView(ProductListView):
    """Same as the product list. Pass the words to find as `q`."""


class FeaturedProductsView(ProductListView):
    queryset = ProductListView.queryset.filter(is_featured=True)


class BestSellersView(ProductListView):
    queryset = ProductListView.queryset.filter(is_best_seller=True)


class ProductDetailView(RetrieveAPIView):
    """Finds a product by ID, or by the slug used in its web address."""

    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = ProductSerializer
    queryset = ProductListView.queryset

    def get_object(self):
        key = self.kwargs["id"]
        if not key.isdecimal():
            return get_object_or_404(self.get_queryset(), slug=key)
        if len(key) > 18:
            raise Http404
        return get_object_or_404(self.get_queryset(), pk=int(key))
