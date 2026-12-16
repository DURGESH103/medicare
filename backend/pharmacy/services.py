from django.db import transaction
from django.utils import timezone

from .models import Prescription


def _approved(user, product):
    return Prescription.objects.filter(
        user=user, product=product, status=Prescription.Status.APPROVED, valid_until__gte=timezone.localdate()
    )


def available_quantity(user, product):
    """The most packs a single valid approval still allows."""
    approvals = _approved(user, product).with_ordered_quantity()
    return max((item.approved_quantity - item.ordered_quantity for item in approvals), default=0)


def claim_prescription(user, product, quantity):
    """
    Finds an approval that covers this quantity. Call inside a transaction: the
    approvals stay locked, so they cannot be used twice or withdrawn meanwhile.
    """
    ids = list(_approved(user, product).select_for_update().order_by("pk").values_list("pk", flat=True))
    approvals = Prescription.objects.filter(pk__in=ids).with_ordered_quantity().order_by("valid_until", "pk")
    return next((item for item in approvals if item.approved_quantity - item.ordered_quantity >= quantity), None)


@transaction.atomic
def review_prescription(prescription_id, user, **decision):
    """Approves or rejects. `decision` holds the fields a pharmacist can set."""
    prescription = Prescription.objects.select_for_update().get(pk=prescription_id)
    for field, value in decision.items():
        setattr(prescription, field, value)
    prescription.clean()
    prescription.record_review(user)
    return prescription
