from datetime import datetime, time, timedelta

import django_filters
from django.conf import settings
from django.utils import timezone

from orders.models import Order
from pharmacy.models import Prescription
from products.models import Product


def start_of(day):
    """Midnight here, worked out in Python because MySQL on Windows has no time zone tables."""
    return timezone.make_aware(datetime.combine(day, time.min))


class OrderFilter(django_filters.FilterSet):
    status = django_filters.ChoiceFilter("order_status", choices=Order.Status.choices)
    payment_status = django_filters.ChoiceFilter(choices=Order.PaymentStatus.choices)
    customer = django_filters.NumberFilter("user_id")
    date_from = django_filters.DateFilter(method="since", label="Placed on or after")
    date_to = django_filters.DateFilter(method="until", label="Placed on or before")

    class Meta:
        model = Order
        fields = []

    def since(self, queryset, name, value):
        return queryset.filter(created_at__gte=start_of(value))

    def until(self, queryset, name, value):
        return queryset.filter(created_at__lt=start_of(value + timedelta(days=1)))


class ProductFilter(django_filters.FilterSet):
    category = django_filters.NumberFilter("category_id")
    is_active = django_filters.BooleanFilter()
    requires_prescription = django_filters.BooleanFilter()
    stock = django_filters.ChoiceFilter(
        choices=[("out", "Out of stock"), ("low", "Low"), ("ok", "Enough")], method="level", label="Stock level"
    )

    class Meta:
        model = Product
        fields = []

    def level(self, queryset, name, value):
        if value == "out":
            return queryset.filter(stock_quantity=0)
        if value == "low":
            return queryset.filter(stock_quantity__range=(1, settings.LOW_STOCK_LEVEL))
        return queryset.filter(stock_quantity__gt=settings.LOW_STOCK_LEVEL)


class PrescriptionFilter(django_filters.FilterSet):
    status = django_filters.ChoiceFilter(choices=Prescription.Status.choices)

    class Meta:
        model = Prescription
        fields = []
