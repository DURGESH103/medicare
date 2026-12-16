"""Staff roles. Created once, so changes made later in the admin are kept."""
FULL = ("add", "change", "delete", "view")
# Permissions whose name is not "<action>_<model>".
CUSTOM = {"manage_customers", "adjust_stock"}

ROLES = {
    "Pharmacist": {
        "pharmacy.prescription": ("view", "change", "review"),
        "products.product": ("view",),
        "categories.category": ("view",),
        "orders.order": ("view",),
        "orders.orderitem": ("view",),
        "accounts.user": ("view",),
        "pharmacy.contactmessage": ("view", "change"),
    },
    "Store manager": {
        "categories.category": FULL,
        "products.product": (*FULL, "adjust_stock"),
        "products.productimage": FULL,
        "orders.order": ("view", "change"),
        "orders.orderitem": ("view",),
        "orders.payment": ("view", "change", "refund"),
        "reviews.review": ("view", "change", "delete"),
        "accounts.user": ("view", "manage_customers"),
        "pharmacy.pharmacysettings": ("view", "change"),
        "pharmacy.article": FULL,
        "pharmacy.contactmessage": ("view", "change"),
        "pharmacy.newslettersubscriber": ("view", "delete"),
    },
}


def create_roles(**kwargs):
    from django.contrib.auth.models import Group, Permission

    for name, models in ROLES.items():
        group, created = Group.objects.get_or_create(name=name)
        if not created:
            continue
        for label, actions in models.items():
            app, model = label.split(".")
            codenames = [action if action in CUSTOM else f"{action}_{model}" for action in actions]
            group.permissions.add(*Permission.objects.filter(content_type__app_label=app, codename__in=codenames))
