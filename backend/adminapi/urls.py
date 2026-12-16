from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import auth, views
from .dashboard import DashboardView

router = SimpleRouter()
for name, viewset in {
    "orders": views.OrderViewSet,
    "payments": views.PaymentViewSet,
    "products": views.ProductViewSet,
    "categories": views.CategoryViewSet,
    "customers": views.CustomerViewSet,
    "prescriptions": views.PrescriptionViewSet,
    "reviews": views.ReviewViewSet,
    "articles": views.ArticleViewSet,
    "messages": views.MessageViewSet,
    "subscribers": views.SubscriberViewSet,
    "staff": views.StaffViewSet,
}.items():
    viewset.lookup_value_regex = "[0-9]{1,18}"
    router.register(name, viewset, basename=f"admin-{name}")

urlpatterns = [
    path("auth/login/", auth.LoginView.as_view(), name="admin-login"),
    path("auth/logout/", auth.LogoutView.as_view(), name="admin-logout"),
    path("auth/refresh/", auth.RefreshView.as_view(), name="admin-refresh"),
    path("auth/me/", auth.MeView.as_view(), name="admin-me"),
    path("auth/password/", auth.ChangePasswordView.as_view(), name="admin-password"),
    path("dashboard/", DashboardView.as_view(), name="admin-dashboard"),
    path("roles/", views.RoleListView.as_view(), name="admin-roles"),
    path("modules/", views.ModuleListView.as_view(), name="admin-modules"),
    path("settings/", views.SettingsView.as_view(), name="admin-settings"),
    path("", include(router.urls)),
]
