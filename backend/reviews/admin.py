from django.contrib import admin

from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    """Staff can hide or remove a review but never write or reword one."""

    list_display = ["product", "rating", "user", "short_comment", "is_visible", "created_at"]
    readonly_fields = ["user", "product", "rating", "comment", "created_at"]
    list_filter = ["is_visible", "rating", "created_at"]
    list_select_related = ["product", "user"]
    search_fields = ["product__name", "user__email", "comment"]

    @admin.display(description="comment")
    def short_comment(self, review):
        return review.comment[:80]

    def has_add_permission(self, request):
        return False
