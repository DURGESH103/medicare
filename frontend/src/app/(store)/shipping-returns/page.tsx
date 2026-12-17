import type { Metadata } from "next";
import { PolicyPage, type PolicySection } from "@/components/ui/PolicyPage";
import { siteConfig } from "@/config/site";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Shipping & returns", description: "Delivery times, costs, returns and refunds." };

const { delivery, contact } = siteConfig;

const sections: PolicySection[] = [
  {
    title: "Delivery times",
    paragraphs: [
      `We deliver ${delivery.areas}, usually in ${delivery.estimate}. Orders placed before ${delivery.dispatchCutoff} on a working day are normally packed the same day.`,
      "Prescription orders are dispatched after a pharmacist has approved the prescription.",
    ],
  },
  {
    title: "Delivery cost",
    paragraphs: [`Delivery costs ${formatPrice(delivery.fee)}. It is free when you spend ${formatPrice(delivery.freeAbove)} or more.`],
  },
  {
    title: "What you can return",
    paragraphs: [`Unopened, unused products in their original packaging can be returned within ${delivery.returnWindowDays} days of delivery.`],
  },
  {
    title: "What we cannot take back",
    paragraphs: ["For everyone's safety, these items cannot be returned unless they arrive damaged, expired or incorrect:"],
    points: ["Medicines, supplements and food", "Opened personal care, baby care and hygiene products", "Health devices with a broken hygiene seal"],
  },
  {
    title: "Damaged or incorrect items",
    paragraphs: [
      `Send a photo to ${contact.email} within 48 hours of delivery. We will replace the item or refund you, including the delivery cost.`,
    ],
  },
  {
    title: "Refunds",
    paragraphs: ["Refunds go back to the original payment method within 5 to 7 working days of us receiving the return."],
  },
];

export default function ShippingReturnsPage() {
  return <PolicyPage title="Shipping & returns" description="Delivery times, costs, returns and refunds." sections={sections} />;
}
