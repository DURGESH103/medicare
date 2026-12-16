from drf_spectacular.utils import extend_schema
from rest_framework.generics import CreateAPIView, ListAPIView, ListCreateAPIView, RetrieveAPIView
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny

from .models import Article, PharmacySettings, Prescription
from .serializers import (
    ArticleSerializer,
    ContactMessageSerializer,
    NewsletterSerializer,
    PharmacySettingsSerializer,
    PrescriptionSerializer,
)


class PublicMixin:
    authentication_classes = []
    permission_classes = [AllowAny]
    filter_backends = []
    pagination_class = None


class PharmacySettingsView(PublicMixin, RetrieveAPIView):
    serializer_class = PharmacySettingsSerializer

    def get_object(self):
        return PharmacySettings.load()


class PrescriptionListView(ListCreateAPIView):
    """
    A customer's own prescriptions. New ones always start as pending; only a
    pharmacist can approve them.
    """

    serializer_class = PrescriptionSerializer
    parser_classes = [MultiPartParser]
    filter_backends = []
    throttle_scope = "prescription-upload"
    queryset = Prescription.objects.none()

    def get_throttles(self):
        return super().get_throttles() if self.request.method == "POST" else []

    def get_queryset(self):
        return (
            Prescription.objects.filter(user=self.request.user).select_related("product").with_ordered_quantity()
        )

    def perform_create(self, serializer):
        prescription = serializer.save(user=self.request.user)
        prescription.history.create(status=prescription.status)


class PrescriptionDetailView(RetrieveAPIView):
    serializer_class = PrescriptionSerializer
    queryset = Prescription.objects.none()
    lookup_field = lookup_url_kwarg = "id"
    get_queryset = PrescriptionListView.get_queryset


class ArticleListView(PublicMixin, ListAPIView):
    serializer_class = ArticleSerializer
    queryset = Article.objects.filter(is_published=True)


class ArticleDetailView(PublicMixin, RetrieveAPIView):
    serializer_class = ArticleSerializer
    queryset = Article.objects.filter(is_published=True)
    lookup_field = "slug"


class ContactView(PublicMixin, CreateAPIView):
    serializer_class = ContactMessageSerializer
    throttle_scope = "contact"


@extend_schema(responses={201: NewsletterSerializer})
class NewsletterView(PublicMixin, CreateAPIView):
    serializer_class = NewsletterSerializer
    throttle_scope = "newsletter"
