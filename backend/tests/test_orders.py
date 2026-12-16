from concurrent.futures import ThreadPoolExecutor

from django.db import connection

from orders.models import Order
from products.models import Product

from .base import ADDRESS, ApiTest, RaceTest


class CheckoutTests(ApiTest):
    def setUp(self):
        super().setUp()
        self.user = self.make_user()
        self.client = self.browser(self.user)
        self.product = self.make_product(price="200.00", discount_price="150.00", stock_quantity=5)

    def stock(self):
        return Product.objects.get(pk=self.product.pk).stock_quantity

    def test_places_an_order(self):
        self.add(self.product, 2)
        response = self.checkout(expected_total=349, total=1, subtotal=1)
        self.assertEqual(response.status_code, 201, response.content)
        order = response.json()
        self.assertEqual((order["subtotal"], order["delivery_fee"], order["total_amount"]), (300, 49, 349))
        self.assertEqual((order["order_status"], order["payment_status"]), ("pending", "pending"))
        self.assertEqual(order["items"][0]["unit_price"], 150)
        self.assertEqual(order["delivery_address"]["city"], "Pune")
        self.assertEqual(self.stock(), 3)
        self.assertEqual(self.client.get("/api/cart/").json()["items"], [])
        self.assertEqual(self.checkout().status_code, 400)  # pressing the button twice

    def test_history_keeps_the_price_paid(self):
        self.add(self.product)
        order = self.checkout().json()
        Product.objects.update(price="900.00", discount_price=None, name="Renamed")
        saved = self.client.get(f"/api/orders/{order['id']}/").json()
        self.assertEqual((saved["items"][0]["unit_price"], saved["items"][0]["product_name"]), (150, "Vitamin C"))
        self.assertEqual(self.client.get("/api/orders/").json()["count"], 1)

    def test_price_change_stops_the_order(self):
        self.add(self.product)
        Product.objects.update(discount_price="180.00")
        response = self.checkout(expected_total=199)
        self.assertEqual(response.status_code, 409)
        self.assertEqual((Order.objects.count(), self.stock()), (0, 5))

    def test_stock_change_stops_the_order(self):
        other = self.make_product("Zinc")
        self.add(self.product, 3)
        self.add(other, 1)
        Product.objects.filter(pk=self.product.pk).update(stock_quantity=2)
        response = self.checkout()
        self.assertEqual(response.status_code, 400)
        self.assertIn("Only 2", response.json()["detail"])
        self.assertEqual(Product.objects.get(pk=other.pk).stock_quantity, 20)
        self.assertEqual(self.client.get("/api/cart/").json()["item_count"], 4)

    def test_validates_delivery_details_and_payment(self):
        self.add(self.product)
        for change in ({"phone": "12"}, {"postal_code": "1"}, {"email": "x"}, {"line1": ""}, {"full_name": " "}):
            response = self.checkout(delivery_address={**ADDRESS, **change})
            self.assertEqual(response.status_code, 400, change)
        self.assertEqual(self.checkout(payment_method="online").status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_cancelling_returns_stock_once(self):
        self.add(self.product, 2)
        order = self.checkout().json()
        response = self.post(f"orders/{order['id']}/cancel/")
        self.assertEqual((response.json()["order_status"], response.json()["payment_status"]), ("cancelled", "cancelled"))
        self.assertEqual(self.stock(), 5)
        self.assertEqual(self.post(f"orders/{order['id']}/cancel/").status_code, 400)
        self.assertEqual(self.stock(), 5)

    def test_shipped_order_cannot_be_cancelled(self):
        self.add(self.product)
        order = self.checkout().json()
        Order.objects.update(order_status="shipped")
        self.assertEqual(self.post(f"orders/{order['id']}/cancel/").status_code, 400)

    def test_orders_are_private(self):
        self.add(self.product)
        order = self.checkout().json()
        other = self.browser(self.make_user("ben@example.com"))
        self.assertEqual(other.get(f"/api/orders/{order['id']}/").status_code, 404)
        self.assertEqual(self.post(f"orders/{order['id']}/cancel/", client=other).status_code, 404)
        self.assertEqual(other.get("/api/orders/").json()["count"], 0)
        self.assertEqual(self.checkout(self.browser()).status_code, 401)


class OversellingTests(RaceTest):
    def run_together(self, jobs):
        def run(job):
            try:
                return job().status_code
            finally:
                connection.close()

        with ThreadPoolExecutor(len(jobs)) as pool:
            return sorted(pool.map(run, jobs))

    def test_last_items_are_sold_once(self):
        product = self.make_product(stock_quantity=3)
        browsers = [self.browser(self.make_user(f"c{number}@example.com")) for number in range(8)]
        for browser in browsers:
            self.assertEqual(self.add(product, client=browser).status_code, 200)
        statuses = self.run_together([lambda b=browser: self.checkout(b) for browser in browsers])
        self.assertEqual(statuses, [201] * 3 + [400] * 5)
        product.refresh_from_db()
        self.assertEqual((product.stock_quantity, Order.objects.count()), (0, 3))

    def test_double_click_places_one_order(self):
        user, product = self.make_user(), self.make_product()
        browsers = [self.browser(user) for _ in range(4)]
        self.add(product, client=browsers[0])
        statuses = self.run_together([lambda b=browser: self.checkout(b) for browser in browsers])
        self.assertEqual(statuses, [201, 400, 400, 400])

    def test_prescription_is_not_used_twice(self):
        user = self.make_user()
        product = self.make_product("Amoxicillin", requires_prescription=True)
        self.make_prescription(user, product, quantity=1)
        browsers = [self.browser(user) for _ in range(3)]
        self.add(product, client=browsers[0])
        self.run_together([lambda b=browser: self.checkout(b) for browser in browsers])
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(self.add(product, client=browsers[0]).status_code, 400)
