from collections import defaultdict
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models import Count, Sum
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import Order, Refund
from pharmacy.models import ContactMessage, Prescription
from products.models import Product

from .base import AdminMixin
from .filters import start_of
from .serializers import OrderRowSerializer, ProductRowSerializer

PERIODS = (7, 30, 90)


def revenue():
    """Money received and kept: paid orders, less what was refunded on them."""
    paid = Order.objects.filter(payment_status=Order.PaymentStatus.PAID)
    received = paid.aggregate(sum=Sum("total_amount"))["sum"] or Decimal(0)
    returned = Refund.objects.filter(order__payment_status=Order.PaymentStatus.PAID).aggregate(sum=Sum("amount"))["sum"]
    return received - (returned or Decimal(0))


def sales(days):
    """Value and number of orders placed each day, without cancelled ones."""
    first = timezone.localdate() - timedelta(days=days - 1)
    totals = defaultdict(lambda: [Decimal(0), 0])
    placed = Order.objects.exclude(order_status=Order.Status.CANCELLED).filter(created_at__gte=start_of(first))
    for created_at, amount in placed.values_list("created_at", "total_amount").iterator():
        day = totals[timezone.localtime(created_at).date()]
        day[0] += amount
        day[1] += 1
    every_day = (first + timedelta(days=number) for number in range(days))
    return [{"date": day, "amount": totals[day][0], "orders": totals[day][1]} for day in every_day]


class DashboardView(AdminMixin, APIView):
    """Each part is included only for staff who may open the page it comes from."""

    needs = {"get": []}

    @extend_schema(parameters=[OpenApiParameter("days", int, enum=PERIODS, default=30)], responses=OpenApiTypes.OBJECT)
    def get(self, request):
        can = request.user.has_perm
        days = request.query_params.get("days")
        days = int(days) if days in {str(period) for period in PERIODS} else 30
        data = {}
        if can("orders.view_order"):
            by_status = dict(Order.objects.order_by().values_list("order_status").annotate(Count("id")))
            recent = Order.objects.select_related("user").annotate(item_count=Sum("items__quantity"))
            data |= {
                "total_orders": sum(by_status.values()),
                "pending_orders": by_status.get(Order.Status.PENDING, 0),
                "orders_by_status": [{"status": key, "count": by_status.get(key, 0)} for key in Order.Status.values],
                "recent_orders": OrderRowSerializer(recent.order_by("-created_at", "-id")[:6], many=True).data,
            }
        if can("orders.view_payment"):
            data |= {"revenue": revenue(), "sales": sales(days)}
        if can("accounts.view_user"):
            data["total_customers"] = get_user_model().objects.filter(is_staff=False, is_active=True).count()
        if can("products.view_product"):
            active = Product.objects.filter(is_active=True)
            low = active.filter(stock_quantity__lte=settings.LOW_STOCK_LEVEL)
            first = low.select_related("category").order_by("stock_quantity", "name")[:6]
            data |= {
                "total_products": active.count(),
                "low_stock_count": low.count(),
                "low_stock": ProductRowSerializer(first, many=True).data,
            }
        if can("pharmacy.view_prescription"):
            data["pending_prescriptions"] = Prescription.objects.filter(status="pending").count()
        if can("pharmacy.view_contactmessage"):
            data["open_messages"] = ContactMessage.objects.filter(is_resolved=False).count()
        return Response(data)
