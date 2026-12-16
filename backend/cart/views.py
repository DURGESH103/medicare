from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product
from products.serializers import ProductSummarySerializer

from .models import Cart, CartItem, WishlistItem
from .serializers import AddToCartSerializer, CartSerializer, ProductIdSerializer, QuantitySerializer
from .services import check_quantity, get_cart, summarise


def cart_response(cart):
    """Every cart endpoint answers with the whole, freshly priced cart."""
    return Response(CartSerializer(summarise(cart)).data)


class CartView(APIView):
    @extend_schema(responses=CartSerializer)
    def get(self, request):
        return cart_response(get_cart(request.user))


class CartAddView(APIView):
    @extend_schema(request=AddToCartSerializer, responses=CartSerializer)
    def post(self, request):
        serializer = AddToCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        product = get_object_or_404(Product.objects.public().select_related("category"), pk=data["product_id"])
        cart = get_cart(request.user)
        with transaction.atomic():
            # One change at a time per cart, so quick taps cannot be lost or doubled.
            Cart.objects.select_for_update().get(pk=cart.pk)
            item = cart.items.filter(product=product).first() or CartItem(cart=cart, product=product, quantity=0)
            item.quantity += data["quantity"]
            check_quantity(request.user, product, item.quantity)
            item.save()
        return cart_response(cart)


class CartItemView(APIView):
    def get_item(self, request, id):
        return get_object_or_404(
            CartItem.objects.select_related("cart", "product__category"), pk=id, cart__user=request.user
        )

    @extend_schema(request=QuantitySerializer, responses=CartSerializer)
    def patch(self, request, id):
        item = self.get_item(request, id)
        serializer = QuantitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        quantity = serializer.validated_data["quantity"]
        # Lowering a quantity is always allowed, even when stock has run down.
        if quantity > item.quantity:
            check_quantity(request.user, item.product, quantity)
        CartItem.objects.filter(pk=item.pk).update(quantity=quantity)
        return cart_response(item.cart)

    @extend_schema(responses=CartSerializer)
    def delete(self, request, id):
        item = self.get_item(request, id)
        item.delete()
        return cart_response(item.cart)


class CartClearView(APIView):
    @extend_schema(responses=CartSerializer)
    def delete(self, request):
        cart = get_cart(request.user)
        cart.items.all().delete()
        return cart_response(cart)


def wishlist_response(user):
    products = [
        item.product
        for item in user.wishlist_items.select_related("product__category").filter(
            product__is_active=True, product__category__is_active=True
        )
    ]
    return Response(ProductSummarySerializer(products, many=True).data)


class WishlistView(APIView):
    @extend_schema(responses=ProductSummarySerializer(many=True))
    def get(self, request):
        return wishlist_response(request.user)

    @extend_schema(request=ProductIdSerializer, responses=ProductSummarySerializer(many=True))
    def post(self, request):
        serializer = ProductIdSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = get_object_or_404(Product.objects.public(), pk=serializer.validated_data["product_id"])
        WishlistItem.objects.get_or_create(user=request.user, product=product)
        return wishlist_response(request.user)


class WishlistItemView(APIView):
    @extend_schema(responses=ProductSummarySerializer(many=True))
    def delete(self, request, product_id):
        request.user.wishlist_items.filter(product_id=product_id).delete()
        return wishlist_response(request.user)
