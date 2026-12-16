import django_filters
from django.db.models import Q

from .models import Product

ORDERINGS = {
    "recommended": ["-is_best_seller", "-is_featured"],
    "price": ["final_price"],
    "-price": ["-final_price"],
    "-rating": ["-rating_average", "-review_count"],
    "-created_at": ["-created_at"],
    "name": ["name"],
}


class ProductFilter(django_filters.FilterSet):
    q = django_filters.CharFilter(method="search", max_length=80, label="Words to find")
    category = django_filters.CharFilter(method="in_categories", label="Category slug or ID. Repeat for more than one")
    min_price = django_filters.NumberFilter("final_price", "gte", min_value=0)
    max_price = django_filters.NumberFilter("final_price", "lte", min_value=0)
    on_offer = django_filters.BooleanFilter("discount_price", "isnull", exclude=True, label="Discounted products")
    in_stock = django_filters.BooleanFilter(method="stocked", label="Available to order")
    requires_prescription = django_filters.BooleanFilter()
    ordering = django_filters.ChoiceFilter(choices=[(key, key) for key in ORDERINGS], method="sort", label="Sort order")

    class Meta:
        model = Product
        fields = []

    def search(self, queryset, name, value):
        for word in value.split():
            queryset = queryset.filter(
                Q(name__icontains=word)
                | Q(brand__icontains=word)
                | Q(summary__icontains=word)
                | Q(category__name__icontains=word)
            )
        return queryset

    def in_categories(self, queryset, name, value):
        values = [item for item in self.data.getlist(name) if item]
        ids = [int(item) for item in values if item.isdecimal() and len(item) < 10]
        return queryset.filter(Q(category__slug__in=values) | Q(category_id__in=ids))

    def stocked(self, queryset, name, value):
        return queryset.filter(stock_quantity__gt=0) if value else queryset.filter(stock_quantity=0)

    def sort(self, queryset, name, value):
        # `id` breaks ties, so a product never repeats or goes missing between pages.
        return queryset.order_by(*ORDERINGS[value], "id")
