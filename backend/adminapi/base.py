from django.contrib.admin.models import ADDITION, CHANGE, DELETION, LogEntry
from django.contrib.contenttypes.models import ContentType
from django.db.models import ProtectedError
from rest_framework.filters import SearchFilter
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import BasePermission
from django_filters.rest_framework import DjangoFilterBackend

from core.exceptions import Conflict

from .authentication import AdminJWTAuthentication


class AdminPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class StaffPermission(BasePermission):
    """
    Staff only, with the permission the view names for this action. A view that
    names none refuses everyone, so a new endpoint is never open by accident.
    """

    message = "Your account does not have access to this."

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and user.is_active and user.is_staff):
            return False
        if getattr(view, "superuser_only", False):
            return user.is_superuser
        needed = view.needs.get(getattr(view, "action", None) or request.method.lower())
        if needed is None:
            return False
        return user.has_perms([needed] if isinstance(needed, str) else needed)


class AdminMixin:
    authentication_classes = [AdminJWTAuthentication]
    permission_classes = [StaffPermission]
    pagination_class = AdminPagination
    filter_backends = [DjangoFilterBackend, SearchFilter]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    # {action or method: permission, or a list of them, or [] for any staff}
    needs = {}

    def log(self, obj, message, flag=CHANGE):
        """Adds to the same history that Django's admin shows."""
        LogEntry.objects.create(
            user=self.request.user,
            content_type=ContentType.objects.get_for_model(obj, for_concrete_model=False),
            object_id=obj.pk,
            object_repr=str(obj)[:200],
            action_flag=flag,
            change_message=message,
        )


def crud(app, model):
    """The usual Django permissions for a model, by action."""
    return {
        "list": f"{app}.view_{model}",
        "retrieve": f"{app}.view_{model}",
        "create": f"{app}.add_{model}",
        "partial_update": f"{app}.change_{model}",
        "destroy": f"{app}.delete_{model}",
    }


class LoggedChanges:
    """For viewsets that add, edit and delete rows."""

    delete_blocked = "This is in use and cannot be deleted."

    def perform_create(self, serializer):
        self.log(serializer.save(), "Added in the dashboard.", ADDITION)

    def perform_update(self, serializer):
        names = ", ".join(sorted(serializer.validated_data)) or "nothing"
        self.log(serializer.save(), f"Changed in the dashboard: {names}.")

    def perform_destroy(self, instance):
        pk = instance.pk
        try:
            instance.delete()
        except ProtectedError:
            raise Conflict(self.delete_blocked) from None
        instance.pk = pk
        self.log(instance, "Deleted in the dashboard.", DELETION)
