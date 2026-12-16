from django.contrib import admin
from django.core.exceptions import PermissionDenied
from django.http import Http404
from django.shortcuts import redirect
from django.urls import path, reverse
from django.utils.html import format_html

from .files import prescription_file_response
from .models import (
    Article,
    ContactMessage,
    NewsletterSubscriber,
    PharmacySettings,
    Prescription,
    PrescriptionStatusChange,
)


@admin.register(PharmacySettings)
class PharmacySettingsAdmin(admin.ModelAdmin):
    fieldsets = [
        (None, {"fields": ["pharmacy_name", "logo"]}),
        ("Contact", {"fields": ["phone", "email", "opening_hours"]}),
        ("Address", {"fields": ["address_line1", "address_line2", "city", "region", "postal_code", "country"]}),
        (
            "Delivery",
            {
                "fields": ["delivery_fee", "free_delivery_above", "delivery_information"],
                "description": "New prices apply to carts straight away.",
            },
        ),
        ("Social links", {"fields": [f"{name}_url" for name in PharmacySettings.SOCIAL_PLATFORMS]}),
    ]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def changelist_view(self, request, extra_context=None):
        """There is one row, so open it directly."""
        if not self.has_view_permission(request):
            raise PermissionDenied
        return redirect("admin:pharmacy_pharmacysettings_change", PharmacySettings.load().pk)


class PrescriptionHistoryInline(admin.TabularInline):
    model = PrescriptionStatusChange
    verbose_name_plural = "decisions"
    fields = readonly_fields = ["status", "note", "changed_by", "created_at"]
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Prescription)
class PrescriptionAdmin(admin.ModelAdmin):
    list_display = ["reference", "status", "patient_name", "product", "user", "created_at", "reviewed_by"]
    list_filter = ["status", "created_at"]
    list_select_related = ["product", "user", "reviewed_by"]
    search_fields = ["reference", "patient_name", "phone", "user__email"]
    inlines = [PrescriptionHistoryInline]
    readonly_fields = [
        "reference", "user", "patient_name", "phone", "notes", "open_file", "packs_ordered", "created_at",
        "reviewed_by", "reviewed_at",
    ]
    fieldsets = [
        ("Request", {"fields": ["reference", "user", "patient_name", "phone", "notes", "open_file", "created_at"]}),
        (
            "Review",
            {
                "fields": ["status", "product", "approved_quantity", "valid_until", "reviewer_note"],
                "description": "Open the file and check the patient, medicine, date and prescriber before approving.",
            },
        ),
        ("History", {"fields": ["packs_ordered", "reviewed_by", "reviewed_at"]}),
    ]

    def get_queryset(self, request):
        return super().get_queryset(request).with_ordered_quantity()

    @admin.display(description="packs ordered")
    def packs_ordered(self, prescription):
        return prescription.ordered_quantity

    @admin.display(description="prescription file")
    def open_file(self, prescription):
        url = reverse("admin:pharmacy_prescription_file", args=[prescription.pk])
        return format_html('<a href="{}" target="_blank" rel="noopener">Open {}</a>', url, prescription.file_name)

    def get_urls(self):
        view = self.admin_site.admin_view(self.file_view)
        return [path("<int:pk>/file/", view, name="pharmacy_prescription_file"), *super().get_urls()]

    def file_view(self, request, pk):
        """One of two ways to read an uploaded prescription. The other is the admin API."""
        prescription = self.get_object(request, pk)
        if prescription is None:
            raise Http404
        if not self.has_view_permission(request, prescription):
            raise PermissionDenied
        return prescription_file_response(prescription)

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def has_change_permission(self, request, obj=None):
        return request.user.has_perm("pharmacy.review_prescription")

    def save_model(self, request, prescription, form, change):
        prescription.record_review(request.user)


@admin.register(Article)
class ArticleAdmin(admin.ModelAdmin):
    list_display = ["title", "topic", "is_published", "position"]
    list_editable = ["is_published", "position"]
    list_filter = ["is_published", "topic"]
    search_fields = ["title"]
    prepopulated_fields = {"slug": ["title"]}


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ["topic", "name", "email", "is_resolved", "created_at"]
    list_editable = ["is_resolved"]
    list_filter = ["is_resolved", "topic"]
    search_fields = ["name", "email", "message"]
    readonly_fields = ["name", "email", "topic", "message", "created_at"]

    def has_add_permission(self, request):
        return False


@admin.register(NewsletterSubscriber)
class NewsletterSubscriberAdmin(admin.ModelAdmin):
    list_display = ["email", "created_at"]
    search_fields = ["email"]
