from django.urls import path

from . import views

urlpatterns = [
    path("pharmacy/settings/", views.PharmacySettingsView.as_view(), name="pharmacy-settings"),
    path("prescriptions/", views.PrescriptionListView.as_view(), name="prescription-list"),
    path("prescriptions/<int:id>/", views.PrescriptionDetailView.as_view(), name="prescription-detail"),
    path("articles/", views.ArticleListView.as_view(), name="article-list"),
    path("articles/<slug:slug>/", views.ArticleDetailView.as_view(), name="article-detail"),
    path("contact/", views.ContactView.as_view(), name="contact"),
    path("newsletter/", views.NewsletterView.as_view(), name="newsletter"),
]
