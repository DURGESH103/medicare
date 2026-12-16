from pathlib import Path

from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile

from orders.models import Order, OrderItem
from pharmacy.models import Prescription

from .base import ApiTest, pdf, png


class PrescriptionUploadTests(ApiTest):
    def setUp(self):
        super().setUp()
        self.user = self.make_user()
        self.client = self.browser(self.user)
        self.medicine = self.make_product("Amoxicillin", requires_prescription=True)

    def upload(self, file=None, client=None, **extra):
        data = {"patient_name": "Asha", "phone": "9876543210", "product_slug": "amoxicillin", "file": file or pdf(), **extra}
        return (client or self.client).post("/api/prescriptions/", data, format="multipart")

    def test_upload_starts_as_pending(self):
        response = self.upload(pdf("../../My scan.pdf"), status="approved", approved_quantity=99)
        self.assertEqual(response.status_code, 201, response.content)
        data = response.json()
        self.assertEqual((data["status"], data["remaining_quantity"]), ("pending", 0))
        self.assertEqual((data["file_name"], data["product_name"]), ("My scan.pdf", "Amoxicillin"))
        self.assertNotIn("file", data)
        saved = Prescription.objects.get()
        if not settings.FILES_IN_DATABASE:
            self.assertTrue(Path(saved.file.path).is_relative_to(Path(settings.PRIVATE_MEDIA_ROOT).resolve()))
        self.assertNotIn("scan", saved.file.name)

    def test_medicine_not_in_the_shop(self):
        self.assertEqual(self.upload(product_slug="").json()["product_name"], "Other medicine")

    def test_rejects_bad_files(self):
        fakes = [
            SimpleUploadedFile("rx.pdf", b"<html>", "application/pdf"),
            SimpleUploadedFile("rx.png", b"MZ", "image/png"),
            SimpleUploadedFile("rx.pdf", b"%PDF-" + b"0" * (5 * 1024 * 1024 + 1), "application/pdf"),
            SimpleUploadedFile("rx.pdf", b"", "application/pdf"),
        ]
        for file in fakes:
            self.assertEqual(self.upload(file).status_code, 400)
        self.assertEqual(Prescription.objects.count(), 0)
        self.assertEqual(self.upload(png()).status_code, 201)

    def test_only_prescription_medicines_can_be_chosen(self):
        self.make_product("Zinc")
        self.assertEqual(self.upload(product_slug="zinc").status_code, 400)

    def test_prescriptions_are_private(self):
        prescription = self.upload().json()
        self.assertEqual(self.client.get(f"/api/prescriptions/{prescription['id']}/").status_code, 200)
        other = self.browser(self.make_user("ben@example.com"))
        self.assertEqual(other.get(f"/api/prescriptions/{prescription['id']}/").status_code, 404)
        self.assertEqual(other.get("/api/prescriptions/").json()["count"], 0)
        self.assertEqual(self.upload(client=self.browser()).status_code, 401)
        self.assertEqual(self.client.get("/media/" + Prescription.objects.get().file.name).status_code, 404)


class PrescriptionOrderTests(ApiTest):
    """Prescription-only medicines need an approval that is valid, in date and not used up."""

    def setUp(self):
        super().setUp()
        self.user = self.make_user()
        self.client = self.browser(self.user)
        self.medicine = self.make_product("Amoxicillin", requires_prescription=True)

    def test_blocked_without_a_valid_approval(self):
        other_user, other_medicine = self.make_user("ben@example.com"), self.make_product("Statin", requires_prescription=True)
        self.make_prescription(self.user, self.medicine, status="pending")
        self.make_prescription(self.user, self.medicine, status="rejected")
        self.make_prescription(self.user, self.medicine, days=-1)
        self.make_prescription(other_user, self.medicine)
        self.make_prescription(self.user, other_medicine)
        response = self.add(self.medicine)
        self.assertEqual(response.status_code, 400)
        self.assertIn("prescription", response.json()["detail"])

    def test_approval_covers_only_the_approved_packs(self):
        prescription = self.make_prescription(self.user, self.medicine, quantity=2)
        self.assertEqual(self.add(self.medicine, 3).status_code, 400)
        cart = self.add(self.medicine, 1).json()
        self.assertEqual(cart["items"][0]["max_quantity"], 2)
        order = self.checkout().json()
        self.assertEqual(OrderItem.objects.get().prescription, prescription)
        self.assertEqual(self.client.get("/api/prescriptions/").json()["results"][0]["remaining_quantity"], 1)
        self.assertEqual(self.add(self.medicine, 2).status_code, 400)
        self.post(f"orders/{order['id']}/cancel/")
        self.assertEqual(self.add(self.medicine, 2).status_code, 200)

    def test_withdrawn_approval_blocks_checkout(self):
        self.make_prescription(self.user, self.medicine)
        self.add(self.medicine)
        Prescription.objects.update(status="rejected")
        self.assertEqual(self.checkout().status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_becoming_prescription_only_blocks_checkout(self):
        product = self.make_product("Gel")
        self.add(product)
        type(product).objects.filter(pk=product.pk).update(requires_prescription=True)
        self.assertEqual(self.checkout().status_code, 400)
