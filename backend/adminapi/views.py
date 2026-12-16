from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.db import transaction
from django.db.models import Count, DecimalField, F, Q, Sum, Value
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView, RetrieveUpdateAPIView
from rest_framework.parsers import JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import GenericViewSet, ModelViewSet, ReadOnlyModelViewSet

from categories.models import Category
from orders.models import Order, Payment
from orders.services import change_status, mark_paid, refund_order
from pharmacy.files import prescription_file_response
from pharmacy.models import Article, ContactMessage, NewsletterSubscriber, PharmacySettings, Prescription
from pharmacy.services import review_prescription
from products.models import Product, ProductImage
from reviews.models import Review

from . import serializers as s
from .base import ADDITION, DELETION, AdminMixin, LoggedChanges, crud
from .filters import OrderFilter, PrescriptionFilter, ProductFilter
from .modules import MODULES

User = get_user_model()


def checked(serializer_class, request):
    serializer = serializer_class(data=request.data)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


class OrderViewSet(AdminMixin, ReadOnlyModelViewSet):
    needs = {
        "list": "orders.view_order",
        "retrieve": "orders.view_order",
        "set_status": ["orders.view_order", "orders.change_order"],
    }
    queryset = Order.objects.select_related("user").annotate(item_count=Sum("items__quantity")).order_by("-created_at", "-id")
    filterset_class = OrderFilter
    search_fields = ["order_number", "user__full_name", "user__email", "user__phone"]

    def get_serializer_class(self):
        return s.OrderRowSerializer if self.action == "list" else s.OrderDetailSerializer

    def get_queryset(self):
        rows = super().get_queryset()
        if self.action == "list":
            return rows
        return rows.prefetch_related("items__product", "items__prescription", "history__changed_by")

    @extend_schema(request=s.OrderStatusSerializer, responses=s.OrderDetailSerializer)
    @action(detail=True, methods=["post"], url_path="status")
    def set_status(self, request, pk=None):
        """Moves an order forward, or cancels it and returns its stock."""
        data = checked(s.OrderStatusSerializer, request)
        order = change_status(self.get_object().pk, data["status"], request.user, data["note"])
        self.log(order, f"Status changed to {order.get_order_status_display()} in the dashboard.")
        return Response(self.get_serializer(self.get_object()).data)


class PaymentViewSet(AdminMixin, ReadOnlyModelViewSet):
    needs = {
        "list": "orders.view_payment",
        "retrieve": "orders.view_payment",
        "mark_paid": ["orders.view_payment", "orders.change_payment"],
        "refund": ["orders.view_payment", "orders.refund_payment"],
    }
    queryset = Payment.objects.select_related("user").prefetch_related("refunds__created_by")
    serializer_class = s.PaymentSerializer
    filterset_class = OrderFilter
    search_fields = ["order_number", "user__full_name", "user__email", "payment_reference"]

    @extend_schema(request=s.MarkPaidSerializer, responses=s.PaymentSerializer)
    @action(detail=True, methods=["post"], url_path="mark-paid")
    def mark_paid(self, request, pk=None):
        mark_paid(self.get_object().pk, checked(s.MarkPaidSerializer, request)["reference"])
        payment = self.get_object()
        self.log(payment, "Marked as paid in the dashboard.")
        return Response(self.get_serializer(payment).data)

    @extend_schema(request=s.RefundInputSerializer, responses=s.PaymentSerializer)
    @action(detail=True, methods=["post"])
    def refund(self, request, pk=None):
        refund = refund_order(self.get_object().pk, request.user, **checked(s.RefundInputSerializer, request))
        payment = self.get_object()
        self.log(payment, f"Refunded {refund.amount} in the dashboard.")
        return Response(self.get_serializer(payment).data)


class CategoryViewSet(LoggedChanges, AdminMixin, ModelViewSet):
    needs = crud("categories", "category")
    queryset = Category.objects.annotate(product_count=Count("products")).order_by("position", "name")
    serializer_class = s.AdminCategorySerializer
    parser_classes = [JSONParser, MultiPartParser]
    search_fields = ["name"]
    delete_blocked = "This category has products. Move them to another category first, or hide the category."


class ProductViewSet(LoggedChanges, AdminMixin, ModelViewSet):
    needs = {
        **crud("products", "product"),
        "stock": ["products.view_product", "products.adjust_stock"],
        "add_image": ["products.change_product", "products.add_productimage"],
        "remove_image": ["products.change_product", "products.delete_productimage"],
    }
    queryset = Product.objects.select_related("category").order_by("name", "id")
    parser_classes = [JSONParser, MultiPartParser]
    filterset_class = ProductFilter
    search_fields = ["name", "sku", "brand"]
    delete_blocked = "This product is part of an order or prescription, so it cannot be deleted. Hide it instead."

    def get_serializer_class(self):
        return s.ProductRowSerializer if self.action == "list" else s.ProductEditSerializer

    @extend_schema(request=s.StockSerializer, responses=s.ProductRowSerializer)
    @action(detail=True, methods=["post"])
    def stock(self, request, pk=None):
        """Adds or removes units, so orders placed at the same moment still count."""
        change = checked(s.StockSerializer, request)["change"]
        product = self.get_object()
        enough = Product.objects.filter(pk=product.pk, stock_quantity__gte=max(-change, 0))
        changed = enough.update(stock_quantity=F("stock_quantity") + change)
        product.refresh_from_db()
        if not changed:
            raise ValidationError(f"Only {product.stock_quantity} in stock.")
        self.log(product, f"Stock changed by {change:+d} to {product.stock_quantity} in the dashboard.")
        return Response(s.ProductRowSerializer(product).data)

    @extend_schema(request=s.AdminProductImageSerializer, responses={201: s.AdminProductImageSerializer})
    @action(detail=True, methods=["post"], url_path="images")
    def add_image(self, request, pk=None):
        product = self.get_object()
        serializer = s.AdminProductImageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        image = serializer.save(product=product, position=product.additional_images.count() + 1)
        self.log(image, "Added in the dashboard.", ADDITION)
        return Response(serializer.data, status.HTTP_201_CREATED)

    @extend_schema(responses={204: None})
    @action(detail=True, methods=["delete"], url_path=r"images/(?P<image_id>[0-9]+)")
    def remove_image(self, request, image_id, pk=None):
        image = get_object_or_404(ProductImage, pk=image_id, product=self.get_object())
        self.log(image, "Deleted in the dashboard.", DELETION)
        image.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CustomerViewSet(AdminMixin, mixins.UpdateModelMixin, ReadOnlyModelViewSet):
    """Customers only. Staff accounts are a 404 here, so they cannot be reached this way."""

    needs = {
        "list": "accounts.view_user",
        "retrieve": "accounts.view_user",
        "partial_update": ["accounts.view_user", "accounts.manage_customers"],
    }
    queryset = (
        User.objects.filter(is_staff=False, is_superuser=False)
        .annotate(
            order_count=Count("orders"),
            total_spent=Coalesce(
                Sum("orders__total_amount", filter=~Q(orders__order_status="cancelled")),
                Value(0),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            ),
        )
        .order_by("-created_at", "-id")
    )
    filterset_fields = ["is_active"]
    search_fields = ["full_name", "email", "phone"]

    def get_serializer_class(self):
        return s.CustomerRowSerializer if self.action == "list" else s.CustomerDetailSerializer

    def perform_update(self, serializer):
        customer = serializer.save()
        self.log(customer, f"{'Unblocked' if customer.is_active else 'Blocked'} in the dashboard.")


class StaffViewSet(AdminMixin, mixins.CreateModelMixin, mixins.UpdateModelMixin, ReadOnlyModelViewSet):
    superuser_only = True
    queryset = (
        User.objects.filter(Q(is_staff=True) | Q(is_superuser=True))
        .prefetch_related("groups", "user_permissions__content_type")
        .order_by("full_name", "id")
    )
    serializer_class = s.StaffSerializer
    search_fields = ["full_name", "email"]

    @transaction.atomic
    def perform_create(self, serializer):
        self.log(serializer.save(), "Staff account added in the dashboard.", ADDITION)

    @transaction.atomic
    def perform_update(self, serializer):
        names = ", ".join(sorted(serializer.validated_data)) or "nothing"
        self.log(serializer.save(), f"Staff account changed in the dashboard: {names}.")


class RoleListView(AdminMixin, ListAPIView):
    superuser_only = True
    queryset = Group.objects.prefetch_related("permissions__content_type").order_by("name")
    serializer_class = s.RoleSerializer
    pagination_class = None
    filter_backends = []


class ModuleListView(AdminMixin, APIView):
    superuser_only = True

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response([{"key": key, "label": label} for key, (label, _, _) in MODULES.items()])


class PrescriptionViewSet(AdminMixin, ReadOnlyModelViewSet):
    needs = {
        "list": "pharmacy.view_prescription",
        "retrieve": "pharmacy.view_prescription",
        "file": "pharmacy.view_prescription",
        "medicines": "pharmacy.view_prescription",
        "review": ["pharmacy.view_prescription", "pharmacy.review_prescription"],
    }
    queryset = Prescription.objects.select_related("user", "product")
    filterset_class = PrescriptionFilter
    search_fields = ["reference", "patient_name", "phone", "user__full_name", "user__email"]

    def get_serializer_class(self):
        return s.PrescriptionRowSerializer if self.action == "list" else s.PrescriptionDetailSerializer

    def get_queryset(self):
        rows = super().get_queryset()
        if self.action == "list":
            return rows
        return rows.with_ordered_quantity().prefetch_related("history__changed_by")

    @extend_schema(request=s.PrescriptionReviewSerializer, responses=s.PrescriptionDetailSerializer)
    @action(detail=True, methods=["post"])
    def review(self, request, pk=None):
        decision = checked(s.PrescriptionReviewSerializer, request)
        prescription = review_prescription(self.get_object().pk, request.user, **decision)
        self.log(prescription, f"{prescription.get_status_display()} in the dashboard.")
        return Response(self.get_serializer(self.get_object()).data)

    @extend_schema(responses={(200, "application/octet-stream"): OpenApiTypes.BINARY})
    @action(detail=True)
    def file(self, request, pk=None):
        prescription = self.get_object()
        self.log(prescription, "Prescription file opened in the dashboard.")
        return prescription_file_response(prescription)

    @extend_schema(responses=OpenApiTypes.OBJECT)
    @action(detail=False, pagination_class=None, filter_backends=[])
    def medicines(self, request):
        """The medicines an approval can be for."""
        rows = Product.objects.filter(requires_prescription=True).order_by("name")
        return Response([{"id": row.pk, "name": row.name} for row in rows])


class ReviewViewSet(
    LoggedChanges, AdminMixin, mixins.UpdateModelMixin, mixins.DestroyModelMixin, ReadOnlyModelViewSet
):
    needs = crud("reviews", "review")
    queryset = Review.objects.select_related("user", "product")
    serializer_class = s.AdminReviewSerializer
    filterset_fields = ["is_visible", "rating"]
    search_fields = ["product__name", "user__email", "user__full_name", "comment"]


class ArticleViewSet(LoggedChanges, AdminMixin, ModelViewSet):
    needs = crud("pharmacy", "article")
    queryset = Article.objects.all()
    serializer_class = s.AdminArticleSerializer
    parser_classes = [JSONParser, MultiPartParser]
    filterset_fields = ["is_published"]
    search_fields = ["title", "topic"]


class MessageViewSet(LoggedChanges, AdminMixin, mixins.UpdateModelMixin, ReadOnlyModelViewSet):
    needs = crud("pharmacy", "contactmessage")
    queryset = ContactMessage.objects.all()
    serializer_class = s.MessageSerializer
    filterset_fields = ["is_resolved"]
    search_fields = ["name", "email", "topic", "message"]


class SubscriberViewSet(LoggedChanges, AdminMixin, mixins.ListModelMixin, mixins.DestroyModelMixin, GenericViewSet):
    needs = crud("pharmacy", "newslettersubscriber")
    queryset = NewsletterSubscriber.objects.all()
    serializer_class = s.SubscriberSerializer
    search_fields = ["email"]


class SettingsView(LoggedChanges, AdminMixin, RetrieveUpdateAPIView):
    needs = {"get": "pharmacy.view_pharmacysettings", "patch": "pharmacy.change_pharmacysettings"}
    queryset = PharmacySettings.objects.none()
    serializer_class = s.SettingsSerializer
    parser_classes = [JSONParser, MultiPartParser]
    filter_backends = []

    def get_object(self):
        return PharmacySettings.load()
