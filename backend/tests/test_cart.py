from products.models import Product

from .base import ApiTest


class CartTests(ApiTest):
    def setUp(self):
        super().setUp()
        self.user = self.make_user()
        self.client = self.browser(self.user)
        self.product = self.make_product(price="200.00", discount_price="150.50")

    def line(self, cart):
        return cart.json()["items"][0]

    def test_add_update_remove_clear(self):
        self.assertEqual(self.client.get("/api/cart/").json()["total"], 0)
        cart = self.add(self.product, 2)
        self.assertEqual(cart.status_code, 200)
        self.assertEqual((cart.json()["subtotal"], cart.json()["delivery_fee"], cart.json()["total"]), (301, 49, 350))
        cart = self.add(self.product)
        self.assertEqual((len(cart.json()["items"]), self.line(cart)["quantity"]), (1, 3))
        url = f"/api/cart/items/{self.line(cart)['id']}/"
        cart = self.client.patch(url, {"quantity": 4}, format="json")
        self.assertEqual((cart.json()["subtotal"], cart.json()["delivery_fee"]), (602, 0))
        self.assertEqual(self.client.delete(url).json()["items"], [])
        self.add(self.product)
        self.assertEqual(self.client.delete("/api/cart/clear/").json()["item_count"], 0)

    def test_prices_sent_by_the_browser_are_ignored(self):
        response = self.post("cart/add/", {"product_id": self.product.pk, "quantity": 1, "price": 1, "unit_price": 1})
        self.assertEqual(self.line(response)["unit_price"], 150.5)

    def test_invalid_quantities(self):
        for quantity in (0, -1, 1.5, "x", 11, 10**9):
            self.assertEqual(self.add(self.product, quantity).status_code, 400, quantity)
        item = self.line(self.add(self.product))["id"]
        for quantity in (0, -5, 11):
            response = self.client.patch(f"/api/cart/items/{item}/", {"quantity": quantity}, format="json")
            self.assertEqual(response.status_code, 400, quantity)

    def test_stock_is_checked(self):
        Product.objects.update(stock_quantity=3)
        self.add(self.product, 2)
        response = self.add(self.product, 2)
        self.assertEqual(response.status_code, 400)
        self.assertIn("Only 3", response.json()["detail"])
        Product.objects.update(stock_quantity=0)
        self.assertIn("out of stock", self.add(self.product).json()["detail"])

    def test_can_lower_quantity_after_stock_runs_down(self):
        item = self.line(self.add(self.product, 5))["id"]
        Product.objects.update(stock_quantity=1)
        response = self.client.patch(f"/api/cart/items/{item}/", {"quantity": 2}, format="json")
        self.assertEqual(response.status_code, 200)

    def test_customers_cannot_touch_each_others_carts(self):
        item = self.line(self.add(self.product))["id"]
        other = self.browser(self.make_user("ben@example.com"))
        self.assertEqual(other.patch(f"/api/cart/items/{item}/", {"quantity": 2}, format="json").status_code, 404)
        self.assertEqual(other.delete(f"/api/cart/items/{item}/").status_code, 404)
        self.assertEqual(other.get("/api/cart/").json()["items"], [])

    def test_hidden_product_cannot_be_added(self):
        Product.objects.update(is_active=False)
        self.assertEqual(self.add(self.product).status_code, 404)

    def test_wishlist(self):
        for _ in range(2):
            saved = self.post("wishlist/", {"product_id": self.product.pk})
            self.assertEqual([item["id"] for item in saved.json()], [self.product.pk])
        self.assertEqual(self.client.delete(f"/api/wishlist/{self.product.pk}/").json(), [])
        self.assertEqual(self.post("wishlist/", {"product_id": 999}).status_code, 404)
