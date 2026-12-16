from django.urls import path

from . import views

urlpatterns = [
    path("", views.ProductListView.as_view(), name="product-list"),
    path("featured/", views.FeaturedProductsView.as_view(), name="product-featured"),
    path("bestsellers/", views.BestSellersView.as_view(), name="product-bestsellers"),
    path("search/", views.ProductSearchView.as_view(), name="product-search"),
    path("<slug:id>/", views.ProductDetailView.as_view(), name="product-detail"),
]
