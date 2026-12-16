from django.urls import path

from . import views

urlpatterns = [
    path("", views.CartView.as_view(), name="cart"),
    path("add/", views.CartAddView.as_view(), name="cart-add"),
    path("items/<int:id>/", views.CartItemView.as_view(), name="cart-item"),
    path("clear/", views.CartClearView.as_view(), name="cart-clear"),
]
