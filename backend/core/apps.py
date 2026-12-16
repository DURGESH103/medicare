from django.apps import AppConfig
from django.db.models.signals import post_migrate


class CoreConfig(AppConfig):
    name = "core"

    def ready(self):
        from .roles import create_roles

        # `core` is the last app, so every permission exists when this runs.
        post_migrate.connect(create_roles, sender=self)
