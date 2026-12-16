from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone

from core.references import new_reference
from pharmacy.models import Prescription
from products.models import Product


def new_order_number():
    return new_reference("ORD")


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Received"
        CONFIRMED = "confirmed", "Confirmed"
        PACKED = "packed", "Packed"
        SHIPPED = "shipped", "On its way"
        DELIVERED = "delivered", "Delivered"
        CANCELLED = "cancelled", "Cancelled"

    class PaymentStatus(models.TextChoices):
        PENDING = "pending", "Waiting for payment"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"
        CANCELLED = "cancelled", "Not needed"

    order_number = models.CharField(max_length=20, unique=True, default=new_order_number, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="orders", verbose_name="customer"
    )
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0)])
    delivery_fee = models.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(0)])
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0)])
    order_status = models.CharField("status", max_length=10, choices=Status, default=Status.PENDING)
    # One of the methods in orders/payments.py.
    payment_method = models.CharField(max_length=20)
    payment_status = models.CharField("payment", max_length=10, choices=PaymentStatus, default=PaymentStatus.PENDING)
    payment_reference = models.CharField(
        max_length=100, blank=True, help_text="Receipt number, or the payment provider's reference."
    )
    # A copy taken at checkout, so later profile changes never alter an order.
    delivery_address = models.JSONField()
    created_at = models.DateTimeField("placed", default=timezone.now, editable=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["user", "-created_at"]),
            models.Index(fields=["order_status", "-created_at"]),
            models.Index(fields=["payment_status"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(total_amount=F("subtotal") + F("delivery_fee")), name="order_total_adds_up"
            )
        ]

    def __str__(self):
        return self.order_number

    @property
    def can_cancel(self):
        return self.order_status in (self.Status.PENDING, self.Status.CONFIRMED)


class OrderStatusChange(models.Model):
    """What happened to an order and when. Customers see it as tracking."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="history")
    status = models.CharField(max_length=10, choices=Order.Status)
    note = models.CharField(max_length=300, blank=True)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="+"
    )
    created_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"{self.order}: {self.get_status_display()}"


class Refund(models.Model):
    """Money returned to a customer. Rows are only ever added."""

    order = models.ForeignKey(Order, on_delete=models.PROTECT, related_name="refunds")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    reason = models.CharField(max_length=300)
    reference = models.CharField(max_length=100, blank=True, help_text="Bank, UPI or receipt number.")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="+")
    created_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        ordering = ["created_at", "id"]
        constraints = [models.CheckConstraint(condition=Q(amount__gt=0), name="refund_amount_positive")]

    def __str__(self):
        return f"{self.amount} for {self.order}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="+")
    # The approval that allowed this medicine to be ordered, for the audit trail.
    prescription = models.ForeignKey(
        Prescription, on_delete=models.PROTECT, null=True, blank=True, related_name="order_items"
    )
    product_name = models.CharField(max_length=150)
    quantity = models.PositiveSmallIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_price = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(fields=["order", "product"], name="order_item_unique_product"),
            models.CheckConstraint(condition=Q(quantity__gte=1), name="order_item_quantity_positive"),
            models.CheckConstraint(
                condition=Q(total_price=F("unit_price") * F("quantity")), name="order_item_total_adds_up"
            ),
        ]

    def __str__(self):
        return f"{self.quantity} × {self.product_name}"


class Payment(Order):
    """The same orders, listed in the admin by how they are paid."""

    class Meta:
        proxy = True
        permissions = [("refund_payment", "Can refund payments")]
