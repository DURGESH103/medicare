from django.urls import path

from . import views

urlpatterns = [
    path("", views.OrderListView.as_view(), name="order-list"),
    path("checkout/", views.CheckoutView.as_view(), name="checkout"),
    path("<int:id>/", views.OrderDetailView.as_view(), name="order-detail"),
    path("<int:id>/cancel/", views.CancelOrderView.as_view(), name="order-cancel"),
]
