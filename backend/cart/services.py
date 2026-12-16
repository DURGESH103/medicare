from decimal import Decimal

from django.conf import settings
from rest_framework.exceptions import ValidationError

from pharmacy.models import PharmacySettings
from pharmacy.services import available_quantity

from .models import Cart


def get_cart(user):
    return Cart.objects.get_or_create(user=user)[0]


def max_quantity(user, product):
    """How many of this product the customer may buy right now."""
    if not product.is_public:
        return 0
    limit = min(product.stock_quantity, settings.MAX_ITEM_QUANTITY)
    if product.requires_prescription:
        limit = min(limit, available_quantity(user, product))
    return limit


def check_quantity(user, product, quantity):
    """Raises an error the customer can act on when they cannot buy this many."""
    if not product.is_public:
        raise ValidationError(f"{product.name} is no longer available. Please remove it from your cart.")
    if product.requires_prescription:
        allowed = available_quantity(user, product)
        if allowed == 0:
            raise ValidationError(f"{product.name} needs a prescription approved by our pharmacist first.")
        if quantity > allowed:
            raise ValidationError(f"Your prescription allows {allowed} of {product.name}.")
    if product.stock_quantity == 0:
        raise ValidationError(f"{product.name} is out of stock.")
    if quantity > product.stock_quantity:
        raise ValidationError(f"Only {product.stock_quantity} of {product.name} left in stock.")
    if quantity > settings.MAX_ITEM_QUANTITY:
        raise ValidationError(f"You can order up to {settings.MAX_ITEM_QUANTITY} of {product.name}.")


def summarise(cart):
    """The cart with prices worked out from the database."""
    items = list(cart.items.select_related("product__category"))
    for item in items:
        item.unit_price = item.product.current_price
        item.line_total = item.unit_price * item.quantity
        item.max_quantity = max_quantity(cart.user, item.product)
    pharmacy = PharmacySettings.load()
    subtotal = sum((item.line_total for item in items), Decimal("0.00"))
    delivery_fee = pharmacy.fee_for(subtotal) if items else Decimal("0.00")
    return {
        "id": cart.pk,
        "items": items,
        "item_count": sum(item.quantity for item in items),
        "subtotal": subtotal,
        "delivery_fee": delivery_fee,
        "total": subtotal + delivery_fee,
        "delivery": {"fee": pharmacy.delivery_fee, "free_above": pharmacy.free_delivery_above},
    }
