"""
The parts of the dashboard a superuser can assign. Each one is a set of ordinary
Django permissions, so groups, this dashboard and Django's own admin all agree.
"""
from django.contrib.auth.models import Permission

# key: (label, permissions to view, extra permissions to manage)
MODULES = {
    "orders": ("Orders", {"orders.view_order", "orders.view_orderitem"}, {"orders.change_order"}),
    "payments": ("Payments", {"orders.view_payment"}, {"orders.change_payment", "orders.refund_payment"}),
    "products": (
        "Products and categories",
        {"products.view_product", "products.view_productimage", "categories.view_category"},
        {
            f"{app}.{action}_{model}"
            for app, model in (("products", "product"), ("products", "productimage"), ("categories", "category"))
            for action in ("add", "change", "delete")
        },
    ),
    "inventory": ("Inventory", {"products.view_product", "categories.view_category"}, {"products.adjust_stock"}),
    "customers": ("Customers", {"accounts.view_user"}, {"accounts.manage_customers"}),
    "prescriptions": (
        "Prescriptions",
        {"pharmacy.view_prescription"},
        {"pharmacy.change_prescription", "pharmacy.review_prescription"},
    ),
    "reviews": ("Reviews", {"reviews.view_review"}, {"reviews.change_review", "reviews.delete_review"}),
    "articles": (
        "Articles",
        {"pharmacy.view_article"},
        {"pharmacy.add_article", "pharmacy.change_article", "pharmacy.delete_article"},
    ),
    "messages": ("Messages", {"pharmacy.view_contactmessage"}, {"pharmacy.change_contactmessage"}),
    "subscribers": (
        "Newsletter",
        {"pharmacy.view_newslettersubscriber"},
        {"pharmacy.delete_newslettersubscriber"},
    ),
    "settings": ("Pharmacy settings", {"pharmacy.view_pharmacysettings"}, {"pharmacy.change_pharmacysettings"}),
}
LEVELS = ("view", "manage")


def access_from(permissions):
    """{"orders": "manage", "products": "view"}. Modules without access are left out."""
    access = {}
    for key, (_, view, manage) in MODULES.items():
        if view <= permissions:
            access[key] = "manage" if manage <= permissions else "view"
    return access


def permissions_for(access):
    """The Permission rows behind {"orders": "manage"}."""
    names = set()
    for key, level in access.items():
        _, view, manage = MODULES[key]
        names |= view | (manage if level == "manage" else set())
    codenames = {name.split(".")[1] for name in names}
    candidates = Permission.objects.select_related("content_type").filter(codename__in=codenames)
    return [item for item in candidates if f"{item.content_type.app_label}.{item.codename}" in names]


def names_of(permissions):
    return {f"{item.content_type.app_label}.{item.codename}" for item in permissions}
