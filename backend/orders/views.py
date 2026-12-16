from django.db.models import Exists, OuterRef, Prefetch
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from reviews.models import Review

from .models import Order, OrderItem
from .serializers import CheckoutSerializer, OrderSerializer
from .services import cancel_order, place_order


class OwnOrders:
    """Customers only ever see their own orders; anyone else's is a 404."""

    serializer_class = OrderSerializer
    filter_backends = []
    queryset = Order.objects.all()

    def get_queryset(self):
        reviewed = Exists(Review.objects.filter(user=self.request.user.pk, product=OuterRef("product")))
        items = OrderItem.objects.select_related("product").annotate(reviewed=reviewed)
        return (
            super()
            .get_queryset()
            .filter(user_id=self.request.user.pk)
            .prefetch_related(Prefetch("items", items), "history")
        )


class OrderListView(OwnOrders, ListAPIView):
    pass


class OrderDetailView(OwnOrders, RetrieveAPIView):
    lookup_field = lookup_url_kwarg = "id"


class CheckoutView(APIView):
    throttle_scope = "checkout"

    @extend_schema(request=CheckoutSerializer, responses={201: OrderSerializer})
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = place_order(request.user, **serializer.validated_data)
        return Response(OrderSerializer(order).data, status.HTTP_201_CREATED)


class CancelOrderView(APIView):
    @extend_schema(request=None, responses=OrderSerializer)
    def post(self, request, id):
        order = get_object_or_404(Order, pk=id, user=request.user)
        return Response(OrderSerializer(cancel_order(order.pk, request.user)).data)
