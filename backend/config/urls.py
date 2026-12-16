from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

from core.views import HealthView, media

api = [
    path("health/", HealthView.as_view(), name="health"),
    path("accounts/", include("accounts.urls")),
    path("categories/", include("categories.urls")),
    path("products/", include("reviews.urls")),
    path("products/", include("products.urls")),
    path("cart/", include("cart.urls")),
    path("wishlist/", include("cart.wishlist_urls")),
    path("orders/", include("orders.urls")),
    path("", include("pharmacy.urls")),
    path("admin/", include("adminapi.urls")),
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path("docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    path("redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(api)),
]

# From a folder: in development only. In production the web server serves /media/.
if settings.FILES_IN_DATABASE:
    urlpatterns.append(path("media/<path:name>", media))
elif settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

admin.site.site_header = admin.site.site_title = "MediCare administration"
admin.site.index_title = "Manage the pharmacy"
