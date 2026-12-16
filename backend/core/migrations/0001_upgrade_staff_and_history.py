"""
Brings databases created before the admin dashboard up to date: gives the
existing roles their new permissions, and gives existing orders and
prescriptions the first entries of their history. A new database has neither,
so nothing happens there.
"""
from django.db import migrations

# group: [(app, model, codename, name)]
NEW_PERMISSIONS = {
    "Pharmacist": [("categories", "category", "view_category", "Can view category")],
    "Store manager": [
        ("accounts", "user", "manage_customers", "Can block and unblock customer accounts"),
        ("products", "product", "adjust_stock", "Can add and remove stock"),
        ("orders", "payment", "refund_payment", "Can refund payments"),
        ("reviews", "review", "change_review", "Can change review"),
    ],
}


def update_roles(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    Permission = apps.get_model("auth", "Permission")
    ContentType = apps.get_model("contenttypes", "ContentType")
    for group in Group.objects.filter(name__in=NEW_PERMISSIONS):
        for app, model, codename, name in NEW_PERMISSIONS[group.name]:
            content_type, _ = ContentType.objects.get_or_create(app_label=app, model=model)
            permission, _ = Permission.objects.get_or_create(
                content_type=content_type, codename=codename, defaults={"name": name}
            )
            group.permissions.add(permission)


def start_history(apps, schema_editor):
    OrderStatusChange = apps.get_model("orders", "OrderStatusChange")
    for order in apps.get_model("orders", "Order").objects.filter(history=None).iterator():
        OrderStatusChange.objects.create(order=order, status="pending", created_at=order.created_at)
        if order.order_status != "pending":
            OrderStatusChange.objects.create(order=order, status=order.order_status, created_at=order.updated_at)

    PrescriptionStatusChange = apps.get_model("pharmacy", "PrescriptionStatusChange")
    for item in apps.get_model("pharmacy", "Prescription").objects.filter(history=None).iterator():
        PrescriptionStatusChange.objects.create(prescription=item, status="pending", created_at=item.created_at)
        if item.status != "pending":
            PrescriptionStatusChange.objects.create(
                prescription=item,
                status=item.status,
                note=item.reviewer_note,
                changed_by_id=item.reviewed_by_id,
                created_at=item.reviewed_at or item.created_at,
            )


class Migration(migrations.Migration):
    dependencies = [
        ("auth", "0012_alter_user_first_name_max_length"),
        ("contenttypes", "0002_remove_content_type_name"),
        ("accounts", "0002_staff_and_tracking"),
        ("categories", "0001_initial"),
        ("orders", "0002_staff_and_tracking"),
        ("pharmacy", "0002_staff_and_tracking"),
        ("products", "0002_staff_and_tracking"),
        ("reviews", "0002_staff_and_tracking"),
    ]
    operations = [
        migrations.RunPython(update_roles, migrations.RunPython.noop),
        migrations.RunPython(start_history, migrations.RunPython.noop),
    ]
