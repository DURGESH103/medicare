from django.db.models import Count, Q
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny

from .models import Category
from .serializers import CategorySerializer


class CategoryListView(ListAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    pagination_class = None
    filter_backends = []
    serializer_class = CategorySerializer
    queryset = (
        Category.objects.filter(is_active=True)
        .annotate(product_count=Count("products", filter=Q(products__is_active=True)))
        .order_by("position", "name")
    )
