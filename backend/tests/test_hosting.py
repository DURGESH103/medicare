import os
from io import StringIO
from unittest import mock

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management import CommandError, call_command
from django.test import override_settings
from django.urls import include, path

from categories.models import Category
from core.files import DatabaseStorage, PrivateDatabaseStorage
from core.views import media

from .base import ApiTest

urlpatterns = [path("media/<path:name>", media), path("", include("config.urls"))]
DATABASE = {**settings.STORAGES, "default": {"BACKEND": "core.files.DatabaseStorage"}}


@override_settings(ROOT_URLCONF=__name__, STORAGES=DATABASE)
class DatabaseFileTests(ApiTest):
    def test_round_trip(self):
        storage, data = DatabaseStorage(), bytes(range(256)) * 20_000  # 5 MB, every byte value
        name = storage.save("products/a.webp", ContentFile(data))
        self.assertEqual((name, storage.size(name)), ("products/a.webp", len(data)))
        self.assertEqual(storage.open(name).read(), data)
        self.assertNotEqual(storage.save("products/a.webp", ContentFile(b"other")), name)
        storage.delete(name)
        self.assertFalse(storage.exists(name))
        with self.assertRaises(FileNotFoundError):
            storage.open(name)

    def test_public_files_are_served(self):
        name = DatabaseStorage().save("products/a.webp", ContentFile(b"picture"))
        response = self.client.get(DatabaseStorage().url(name))
        self.assertEqual(b"".join(response.streaming_content), b"picture")
        self.assertEqual(response["Content-Type"], "image/webp")
        self.assertIn("immutable", response["Cache-Control"])
        self.assertEqual(self.client.get("/media/products/missing.webp").status_code, 404)

    def test_private_files_have_no_address(self):
        name = PrivateDatabaseStorage().save("prescriptions/a.pdf", ContentFile(b"%PDF-"))
        self.assertEqual(self.client.get(f"/media/{name}").status_code, 404)
        self.assertFalse(DatabaseStorage().exists(name))
        with self.assertRaises(ValueError):
            PrivateDatabaseStorage().url(name)


class PrepareServerTests(ApiTest):
    def prepare(self, **env):
        # The database and its tables exist already.
        with (
            mock.patch.dict(os.environ, env),
            mock.patch("core.management.commands.prepare_server.Command.create_database"),
            mock.patch("core.management.commands.prepare_server.call_command") as commands,
        ):
            call_command("prepare_server", stdout=StringIO())
        return [call.args[0] for call in commands.call_args_list]

    def test_creates_one_administrator(self):
        env = {"ADMIN_EMAIL": "Owner@Example.com", "ADMIN_PASSWORD": "teal-river-lantern-9", "SEED_DEMO": "False"}
        self.assertEqual(self.prepare(**env), ["migrate"])
        owner = get_user_model().objects.get(is_superuser=True)
        self.assertEqual((owner.email, owner.is_staff), ("owner@example.com", True))
        self.assertTrue(owner.check_password("teal-river-lantern-9"))
        self.prepare(**{**env, "ADMIN_EMAIL": "second@example.com", "ADMIN_PASSWORD": "another-long-one-7"})
        self.assertEqual(get_user_model().objects.filter(is_superuser=True).count(), 1)

    def test_refuses_weak_passwords_and_customers(self):
        self.make_user("asha@example.com")
        for email, password in (("owner@example.com", "password"), ("asha@example.com", "teal-river-lantern-9")):
            with self.assertRaises(CommandError):
                self.prepare(ADMIN_EMAIL=email, ADMIN_PASSWORD=password)
        self.assertFalse(get_user_model().objects.filter(is_superuser=True).exists())

    def test_samples_are_not_added_back(self):
        self.make_product()
        call_command("seed_demo", if_empty=True, stdout=StringIO())
        self.assertEqual(Category.objects.count(), 1)
