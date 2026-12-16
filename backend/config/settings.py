"""
Settings come from environment variables, or from backend/.env in development.
See .env.example for every option.
"""
from datetime import timedelta
from pathlib import Path

import environ

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env()
environ.Env.read_env(BASE_DIR / ".env")

# Required: the server refuses to start without a secret key.
SECRET_KEY = env.str("SECRET_KEY")
DEBUG = env.bool("DEBUG", default=False)
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=[])
# Set by Render to the address it gave this service.
if env.str("RENDER_EXTERNAL_HOSTNAME", default=""):
    ALLOWED_HOSTS.append(env.str("RENDER_EXTERNAL_HOSTNAME"))

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "django_filters",
    "rest_framework",
    "rest_framework_simplejwt.token_blacklist",
    "drf_spectacular",
    "accounts",
    "categories",
    "products",
    "cart",
    "reviews",
    "pharmacy",
    "orders",
    "adminapi",
    "core",  # keep last, see core/apps.py
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

if not DEBUG:
    # Serves the styles of Django's own admin. `runserver` does this itself.
    MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# Database

DATABASES = {
    "default": {
        # "django_tidb" for TiDB Cloud, a hosted database that works like MySQL.
        "ENGINE": env.str("DB_ENGINE", default="django.db.backends.mysql"),
        "NAME": env.str("DB_NAME", default="medicare_db"),
        "USER": env.str("DB_USER", default="medicare"),
        "PASSWORD": env.str("DB_PASSWORD", default=""),
        "HOST": env.str("DB_HOST", default="127.0.0.1"),
        "PORT": env.str("DB_PORT", default="3306"),
        "CONN_MAX_AGE": env.int("DB_CONN_MAX_AGE", default=60),
        "CONN_HEALTH_CHECKS": True,
        "OPTIONS": {
            "charset": "utf8mb4",
            # Reject invalid data instead of silently truncating it.
            "init_command": "SET sql_mode='STRICT_TRANS_TABLES'",
            # Stock is read after waiting for a lock, so reads must see committed data.
            "isolation_level": "read committed",
        },
        "TEST": {"CHARSET": "utf8mb4", "COLLATION": "utf8mb4_0900_ai_ci"},
    }
}
# For a database reached over the internet: encrypt, and check that it is the right server.
if env.str("DB_SSL_CA", default=""):
    DATABASES["default"]["OPTIONS"].update(ssl_mode="VERIFY_IDENTITY", ssl={"ca": env.str("DB_SSL_CA")})
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Rate limits are counted here. Use Redis when running more than one process.
CACHES = {"default": env.cache("CACHE_URL", default="locmemcache://")}

# Accounts and API

AUTH_USER_MODEL = "accounts.User"
AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
        "OPTIONS": {"user_attributes": ["email", "full_name"]},
    },
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]
PASSWORD_RESET_TIMEOUT = 60 * 60  # one hour

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["accounts.authentication.CookieJWTAuthentication"],
    # Private unless a view opts out, so a new endpoint is never public by accident.
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    # JSON only: another site cannot send it from a browser without a CORS check.
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_FILTER_BACKENDS": ["django_filters.rest_framework.DjangoFilterBackend"],
    "DEFAULT_PAGINATION_CLASS": "core.pagination.StandardPagination",
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "core.exceptions.exception_handler",
    "COERCE_DECIMAL_TO_STRING": False,
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.ScopedRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {
        "login": "10/min",
        "admin-login": "10/min",
        "register": "10/hour",
        "password-reset": "5/hour",
        "password-reset-confirm": "10/hour",
        "token-refresh": "60/min",
        "checkout": "20/hour",
        "prescription-upload": "20/hour",
        "contact": "5/hour",
        "newsletter": "10/hour",
        "review": "20/hour",
    },
    # How many trusted proxies sit in front of Django. With 0, X-Forwarded-For is ignored.
    "NUM_PROXIES": env.int("NUM_PROXIES", default=0),
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    # A password change signs out every device.
    "CHECK_REVOKE_TOKEN": True,
    "SIGNING_KEY": env.str("JWT_SIGNING_KEY", default=SECRET_KEY),
}
AUTH_COOKIE_ACCESS = "medicare_access"
AUTH_COOKIE_REFRESH = "medicare_refresh"
AUTH_COOKIE_SECURE = not DEBUG
# The admin dashboard has its own, shorter session. Staff sign in again each working day.
ADMIN_COOKIE_ACCESS = "medicare_admin_access"
ADMIN_COOKIE_REFRESH = "medicare_admin_refresh"
ADMIN_SESSION_LIFETIME = timedelta(hours=10)

SPECTACULAR_SETTINGS = {
    "TITLE": "MediCare API",
    "DESCRIPTION": "Pharmacy storefront API. Sign in with /api/accounts/login/ and your browser keeps the session.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    # Exact versions: the default is "latest", and ReDoc 3 does not load this way.
    "SWAGGER_UI_DIST": "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0",
    "REDOC_DIST": "https://cdn.jsdelivr.net/npm/redoc@2.5.4",
    "ENUM_NAME_OVERRIDES": {
        "OrderStatusEnum": "orders.models.Order.Status",
        "PaymentStatusEnum": "orders.models.Order.PaymentStatus",
        "PrescriptionStatusEnum": "pharmacy.models.Prescription.Status",
        "PrescriptionDecisionEnum": "adminapi.serializers.DECISIONS",
    },
    # Open in development, staff only in production.
    "SERVE_PERMISSIONS": [
        "rest_framework.permissions.AllowAny" if DEBUG else "rest_framework.permissions.IsAdminUser"
    ],
}

# Frontend

# Used for links in emails.
FRONTEND_URL = env.str("FRONTEND_URL", default="http://localhost:3000").rstrip("/")
# Only the listed origins may call the API from a browser.
CORS_ALLOWED_ORIGINS = env.list("FRONTEND_ORIGINS", default=[FRONTEND_URL])
CORS_ALLOW_CREDENTIALS = True
CORS_URLS_REGEX = r"^/api/"
CSRF_TRUSTED_ORIGINS = CORS_ALLOWED_ORIGINS

# Business rules. Keep the formats in step with frontend/src/config/site.ts.

MAX_ITEM_QUANTITY = 10
PRESCRIPTION_MAX_MB = 5
PRESCRIPTION_VALID_DAYS = 30
IMAGE_MAX_MB = 5
LOW_STOCK_LEVEL = 10
PHONE_PATTERN = r"(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}"
POSTAL_CODE_PATTERN = r"[1-9]\d{5}"

# Files

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
# Prescriptions. Never put this inside MEDIA_ROOT or serve it directly.
PRIVATE_MEDIA_ROOT = env.str("PRIVATE_MEDIA_ROOT", default=str(BASE_DIR / "private_media"))

# "folder" keeps uploads in the folders above. "database" is for hosts that empty
# their disk on every restart, such as Render's free plan. Choose before adding files.
FILE_STORAGE = env.str("FILE_STORAGE", default="folder")
if FILE_STORAGE not in ("folder", "database"):
    raise ValueError('FILE_STORAGE must be "folder" or "database"')
FILES_IN_DATABASE = FILE_STORAGE == "database"
STORAGES = {
    "default": {
        "BACKEND": "core.files.DatabaseStorage" if FILES_IN_DATABASE else "django.core.files.storage.FileSystemStorage"
    },
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedStaticFilesStorage"},
}

# Email. Printed to the console until a mail server is set.

if env.str("EMAIL_HOST", default=""):
    EMAIL_HOST = env.str("EMAIL_HOST")
    EMAIL_PORT = env.int("EMAIL_PORT", default=587)
    EMAIL_HOST_USER = env.str("EMAIL_HOST_USER", default="")
    EMAIL_HOST_PASSWORD = env.str("EMAIL_HOST_PASSWORD", default="")
    EMAIL_USE_TLS = env.bool("EMAIL_USE_TLS", default=True)
    EMAIL_TIMEOUT = 10
else:
    EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
DEFAULT_FROM_EMAIL = env.str("DEFAULT_FROM_EMAIL", default="care@example.com")

LANGUAGE_CODE = "en-us"
TIME_ZONE = env.str("TIME_ZONE", default="Asia/Kolkata")
USE_I18N = True
USE_TZ = True

if not DEBUG:
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_SSL_REDIRECT = env.bool("SECURE_SSL_REDIRECT", default=True)
    SECURE_HSTS_SECONDS = env.int("SECURE_HSTS_SECONDS", default=0)
    # Turn on only behind a proxy that always sets X-Forwarded-Proto itself.
    if env.bool("BEHIND_HTTPS_PROXY", default=False):
        SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
