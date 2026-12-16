from django import forms
from django.contrib import admin, messages
from django.utils.html import format_html_join
from rest_framework.exceptions import ValidationError

from .models import Order, OrderItem, OrderStatusChange, Payment
from .payments import label_for
from .services import change_status, next_statuses


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    fields = readonly_fields = ["product_name", "quantity", "unit_price", "total_price", "prescription"]
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


class HistoryInline(admin.TabularInline):
    model = OrderStatusChange
    verbose_name_plural = "history"
    fields = readonly_fields = ["status", "note", "changed_by", "created_at"]
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


class OrderForm(forms.ModelForm):
    def clean_order_status(self):
        new, old = self.cleaned_data["order_status"], self.instance.order_status
        if new != old and new not in next_statuses(self.instance):
            raise forms.ValidationError("An order only moves forward, and cannot be cancelled after it leaves the store")
        return new


class BaseOrderAdmin(admin.ModelAdmin):
    list_filter = ["order_status", "payment_status", "created_at"]
    list_select_related = ["user"]
    search_fields = ["order_number", "user__email", "user__full_name", "payment_reference"]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    @admin.display(description="payment method")
    def method(self, order):
        return label_for(order.payment_method)


@admin.register(Order)
class OrderAdmin(BaseOrderAdmin):
    form = OrderForm
    list_display = ["order_number", "user", "order_status", "payment_status", "total_amount", "created_at"]
    inlines = [OrderItemInline, HistoryInline]
    fieldsets = [
        (None, {"fields": ["order_number", "order_status", "created_at"]}),
        ("Customer", {"fields": ["user", "address"]}),
        ("Amounts", {"fields": ["subtotal", "delivery_fee", "total_amount", "method", "payment_status"]}),
    ]
    readonly_fields = [
        "order_number", "created_at", "user", "address", "subtotal", "delivery_fee", "total_amount", "method",
        "payment_status",
    ]

    @admin.display(description="deliver to")
    def address(self, order):
        order_of_lines = ["full_name", "phone", "email", "line1", "line2", "city", "region", "postal_code"]
        lines = [(order.delivery_address.get(key),) for key in order_of_lines if order.delivery_address.get(key)]
        return format_html_join("", "{}<br>", lines)

    def get_readonly_fields(self, request, order=None):
        closed = order and order.order_status in (Order.Status.CANCELLED, Order.Status.DELIVERED)
        return [*self.readonly_fields, *(["order_status"] if closed else [])]

    def save_model(self, request, order, form, change):
        if "order_status" not in form.changed_data:
            return
        try:
            change_status(order.pk, order.order_status, request.user)
        except ValidationError as error:  # the order changed while this page was open
            self.message_user(request, f"Not saved. {error.detail[0]}", messages.ERROR)


class PaymentForm(forms.ModelForm):
    def clean_payment_status(self):
        new, old = self.cleaned_data["payment_status"], self.instance.payment_status
        open_statuses = (Order.PaymentStatus.PENDING, Order.PaymentStatus.FAILED)
        if new != old and (old not in open_statuses or new == Order.PaymentStatus.REFUNDED):
            raise forms.ValidationError("Use the admin dashboard to refund a payment. A finished payment cannot change")
        return new


@admin.register(Payment)
class PaymentAdmin(BaseOrderAdmin):
    """Record cash received and references. Refunds are made in the admin dashboard."""

    form = PaymentForm
    list_display = ["order_number", "user", "method", "total_amount", "payment_status", "payment_reference", "created_at"]
    list_filter = ["payment_status", "payment_method", "created_at"]
    fields = ["order_number", "user", "total_amount", "method", "payment_status", "payment_reference"]
    readonly_fields = ["order_number", "user", "total_amount", "method"]
    actions = ["mark_paid"]

    def save_model(self, request, payment, form, change):
        payment.save(update_fields=["payment_status", "payment_reference", "updated_at"])

    @admin.action(description="Mark selected payments as paid", permissions=["change"])
    def mark_paid(self, request, queryset):
        count = queryset.filter(payment_status=Order.PaymentStatus.PENDING).update(payment_status=Order.PaymentStatus.PAID)
        self.message_user(request, f"{count} marked as paid.")
