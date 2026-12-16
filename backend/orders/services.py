from decimal import Decimal

from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import ValidationError

from cart.models import Cart
from cart.services import check_quantity, get_cart
from core.exceptions import Conflict
from pharmacy.models import PharmacySettings
from pharmacy.services import claim_prescription
from products.models import Product

from .models import Order, OrderItem, Refund
from .payments import METHODS


def place_order(user, delivery_address, payment_method, expected_total=None):
    """
    Turns the customer's saved cart into an order. Prices, stock and prescriptions
    are all checked here, while the products are locked, so two customers can
    never buy the same last item.
    """
    get_cart(user)
    with transaction.atomic():
        cart = Cart.objects.select_for_update().get(user=user)
        items = list(cart.items.order_by("product_id"))
        if not items:
            raise ValidationError("Your cart is empty.")
        # Locked in a fixed order, so two checkouts cannot block each other.
        products = {
            product.pk: product
            for product in Product.objects.select_for_update(of=("self",))
            .select_related("category")
            .filter(pk__in=[item.product_id for item in items])
            .order_by("pk")
        }

        lines = []
        for item in items:
            product = products[item.product_id]
            check_quantity(user, product, item.quantity)
            prescription = None
            if product.requires_prescription:
                prescription = claim_prescription(user, product, item.quantity)
                if prescription is None:
                    raise ValidationError(f"{product.name} needs a prescription approved by our pharmacist first.")
            lines.append(
                OrderItem(
                    product=product,
                    prescription=prescription,
                    product_name=product.name,
                    quantity=item.quantity,
                    unit_price=product.current_price,
                    total_price=product.current_price * item.quantity,
                )
            )

        subtotal = sum((line.total_price for line in lines), Decimal("0.00"))
        delivery_fee = PharmacySettings.load().fee_for(subtotal)
        if expected_total is not None and expected_total != subtotal + delivery_fee:
            raise Conflict("Prices have changed since you opened this page. Please check the new total.")

        order = Order.objects.create(
            user=user,
            subtotal=subtotal,
            delivery_fee=delivery_fee,
            total_amount=subtotal + delivery_fee,
            payment_method=payment_method,
            delivery_address=delivery_address,
        )
        for line in lines:
            line.order = order
            Product.objects.filter(pk=line.product_id).update(stock_quantity=F("stock_quantity") - line.quantity)
        OrderItem.objects.bulk_create(lines)
        order.history.create(status=order.order_status)
        cart.items.all().delete()

    METHODS[payment_method].start(order)
    return order


Status, PaymentStatus = Order.Status, Order.PaymentStatus
# The normal path of an order. It only ever moves forward.
STEPS = [Status.PENDING, Status.CONFIRMED, Status.PACKED, Status.SHIPPED, Status.DELIVERED]
CUSTOMER_CAN_CANCEL = {Status.PENDING, Status.CONFIRMED}
STAFF_CAN_CANCEL = CUSTOMER_CAN_CANCEL | {Status.PACKED}


@transaction.atomic
def cancel_order(order_id, user, by_staff=False, note=""):
    """Cancels an order and puts its items back in stock."""
    order = Order.objects.select_for_update().get(pk=order_id)
    if order.order_status not in (STAFF_CAN_CANCEL if by_staff else CUSTOMER_CAN_CANCEL):
        raise ValidationError(
            "An order that has left the store, or is already cancelled, cannot be cancelled."
            if by_staff
            else "This order can no longer be cancelled. Please contact us for help."
        )
    for item in order.items.order_by("product_id"):
        Product.objects.filter(pk=item.product_id).update(stock_quantity=F("stock_quantity") + item.quantity)
    order.order_status = Status.CANCELLED
    if order.payment_status == PaymentStatus.PENDING:
        order.payment_status = PaymentStatus.CANCELLED
    order.save(update_fields=["order_status", "payment_status", "updated_at"])
    order.history.create(status=order.order_status, changed_by=user, note=note)
    return order


def next_statuses(order):
    """What staff can change an order to now."""
    if order.order_status not in STEPS:
        return []
    later = STEPS[STEPS.index(order.order_status) + 1 :]
    return [*later, *([Status.CANCELLED] if order.order_status in STAFF_CAN_CANCEL else [])]


@transaction.atomic
def change_status(order_id, status, user, note=""):
    """Used by staff. A cancelled order stays cancelled, because its stock has been returned."""
    if status == Status.CANCELLED:
        return cancel_order(order_id, user, by_staff=True, note=note)
    order = Order.objects.select_for_update().get(pk=order_id)
    if status not in next_statuses(order):
        raise ValidationError(f"This order is already {order.get_order_status_display().lower()}.")
    order.order_status = status
    order.save(update_fields=["order_status", "updated_at"])
    order.history.create(status=status, changed_by=user, note=note)
    return order


@transaction.atomic
def mark_paid(order_id, reference=""):
    """Records money received, such as cash taken on delivery."""
    order = Order.objects.select_for_update().get(pk=order_id)
    if order.payment_status not in (PaymentStatus.PENDING, PaymentStatus.FAILED):
        raise ValidationError("This order is not waiting for a payment.")
    order.payment_status = PaymentStatus.PAID
    order.payment_reference = reference or order.payment_reference
    order.save(update_fields=["payment_status", "payment_reference", "updated_at"])
    return order


def refundable_amount(order):
    if order.payment_status != PaymentStatus.PAID:
        return Decimal("0.00")
    return order.total_amount - sum((refund.amount for refund in order.refunds.all()), Decimal("0.00"))


@transaction.atomic
def refund_order(order_id, user, amount, reason, reference=""):
    """
    Records a refund. With cash on delivery staff return the money themselves; an
    online payment method would ask its provider to send it here.
    """
    order = Order.objects.select_for_update().get(pk=order_id)
    left = refundable_amount(order)
    if left <= 0:
        raise ValidationError("Only a paid order can be refunded.")
    if not 0 < amount <= left:
        raise ValidationError(f"Enter an amount up to {left}.")
    refund = Refund.objects.create(order=order, amount=amount, reason=reason, reference=reference, created_by=user)
    if amount == left:
        order.payment_status = PaymentStatus.REFUNDED
        order.save(update_fields=["payment_status", "updated_at"])
    return refund
