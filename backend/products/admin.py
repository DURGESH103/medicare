from django import forms
from django.conf import settings
from django.contrib import admin
from django.db.models import F
from django.utils.html import format_html

from .models import Product, ProductImage


class StockFilter(admin.SimpleListFilter):
    title = "stock level"
    parameter_name = "stock"

    def lookups(self, request, model_admin):
        return [("out", "Out of stock"), ("low", f"Low ({settings.LOW_STOCK_LEVEL} or fewer)")]

    def queryset(self, request, queryset):
        if self.value() == "out":
            return queryset.filter(stock_quantity=0)
        if self.value() == "low":
            return queryset.filter(stock_quantity__range=(1, settings.LOW_STOCK_LEVEL))
        return queryset


class ProductForm(forms.ModelForm):
    """
    Existing stock is changed by adding or removing units, not by typing a new
    total, which could undo orders placed while the page was open.
    """

    stock_change = forms.IntegerField(
        label="Add or remove stock", required=False, help_text="Units to add. Use a minus sign to remove, like -5."
    )

    class Meta:
        model = Product
        fields = "__all__"

    def clean_stock_change(self):
        change = self.cleaned_data["stock_change"] or 0
        if self.instance.pk and self.instance.stock_quantity + change < 0:
            raise forms.ValidationError(f"Only {self.instance.stock_quantity} in stock")
        return change


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    form = ProductForm
    list_display = ["thumbnail", "name", "sku", "category", "price", "discount_price", "stock", "requires_prescription", "is_active"]
    list_display_links = ["thumbnail", "name"]
    list_editable = ["is_active"]
    list_filter = [StockFilter, "is_active", "category", "requires_prescription", "is_featured", "is_best_seller"]
    list_select_related = ["category"]
    search_fields = ["name", "sku", "brand"]
    prepopulated_fields = {"slug": ["name"]}
    inlines = [ProductImageInline]
    save_on_top = True

    @admin.display(description="")
    def thumbnail(self, product):
        return format_html('<img src="{}" width="44" height="44" alt="" style="border-radius:6px">', product.product_image.url)

    @admin.display(description="Stock", ordering="stock_quantity")
    def stock(self, product):
        if product.stock_quantity > settings.LOW_STOCK_LEVEL:
            return product.stock_quantity
        return format_html('<strong style="color:#ba2121">{}</strong>', product.stock_quantity or "Out of stock")

    def get_fieldsets(self, request, product=None):
        stock = ["stock_quantity", "stock_change"] if product else ["stock_quantity"]
        history = [("History", {"fields": ["rating_average", "review_count", "created_at", "updated_at"]})]
        return [
            (None, {"fields": ["name", "slug", "sku", "brand", "category", "pack_size"]}),
            ("Price", {"fields": ["price", "discount_price"]}),
            ("Inventory", {"fields": stock}),
            ("Visibility", {"fields": ["is_active", "is_featured", "is_best_seller", "requires_prescription"]}),
            ("Description", {"fields": ["product_image", "summary", "description", "highlights", "details"]}),
            ("Use and safety", {"fields": ["directions", "safety"]}),
            *(history if product else []),
        ]

    def get_readonly_fields(self, request, product=None):
        calculated = ["rating_average", "review_count", "created_at", "updated_at"]
        return ["stock_quantity", *calculated] if product else calculated

    def save_model(self, request, product, form, change):
        if not change:
            return super().save_model(request, product, form, change)
        skip = {"id", "stock_quantity", "rating_average", "review_count"}
        product.save(update_fields=[f.name for f in Product._meta.concrete_fields if f.name not in skip])
        units = form.cleaned_data.get("stock_change")
        if units:
            Product.objects.filter(pk=product.pk).update(stock_quantity=F("stock_quantity") + units)
