"""
Gets a hosted server ready each time it starts, for hosts without a terminal.
Safe to repeat: it only adds what is missing.
"""
import os

import MySQLdb
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.core.validators import validate_email


class Command(BaseCommand):
    help = "Creates the database, its tables, the first catalogue (SEED_DEMO=True) and the first administrator."

    def handle(self, *args, **options):
        self.create_database()
        call_command("migrate", interactive=False)
        if os.environ.get("SEED_DEMO", "").lower() == "true":
            call_command("seed_demo", if_empty=True)
            call_command("load_shop")
        self.create_administrator()

    def create_database(self):
        db = settings.DATABASES["default"]
        secure = {key: db["OPTIONS"][key] for key in ("ssl", "ssl_mode") if key in db["OPTIONS"]}
        connection = MySQLdb.connect(
            host=db["HOST"], port=int(db["PORT"]), user=db["USER"], password=db["PASSWORD"], connect_timeout=20, **secure
        )
        name = db["NAME"].replace("`", "``")
        with connection, connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM information_schema.schemata WHERE schema_name = %s", [db["NAME"]])
            if not cursor.fetchone():
                # MySQL's own default, but not TiDB's, where searches would tell capitals apart.
                cursor.execute(f"CREATE DATABASE `{name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci")
            if "tidb" in connection.get_server_info().lower():
                try:
                    # Off by default: the database's own checks, such as "a price is above zero".
                    cursor.execute("SET GLOBAL tidb_enable_check_constraint = ON")
                except MySQLdb.Error:
                    self.stdout.write("This TiDB does not allow check constraints. The app still checks every value.")

    def create_administrator(self):
        """From ADMIN_EMAIL and ADMIN_PASSWORD, only while there is no superuser at all."""
        User = get_user_model()
        email, password = os.environ.get("ADMIN_EMAIL", "").strip(), os.environ.get("ADMIN_PASSWORD", "")
        if User.objects.filter(is_superuser=True).exists():
            return
        if not email or not password:
            self.stdout.write(self.style.WARNING("There is no administrator. Set ADMIN_EMAIL and ADMIN_PASSWORD."))
            return
        user = User(email=email, full_name="Administrator")
        try:
            validate_email(email)
            validate_password(password, user)
        except ValidationError as error:
            raise CommandError("ADMIN_EMAIL or ADMIN_PASSWORD: " + " ".join(error.messages)) from None
        if User.objects.filter(email=email.lower()).exists():
            # Never promote: someone may have registered in the shop with this address.
            raise CommandError("ADMIN_EMAIL already belongs to a customer. Use another address.")
        User.objects.create_superuser(email, password, full_name="Administrator")
        self.stdout.write(self.style.SUCCESS("Administrator created"))
