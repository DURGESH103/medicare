/** MOCK DATA: sample answers. Review against your own policies before launch. */
import { siteConfig } from "@/config/site";
import { formatPrice } from "@/lib/format";
import type { FaqGroup } from "@/types/content";

const { delivery, prescription, contact } = siteConfig;

export const faqGroups: FaqGroup[] = [
  {
    title: "Orders and delivery",
    items: [
      {
        question: "How long does delivery take?",
        answer: `Most orders arrive in ${delivery.estimate}. Orders placed before ${delivery.dispatchCutoff} on a working day are usually packed the same day.`,
      },
      {
        question: "How much does delivery cost?",
        answer: `Delivery is ${formatPrice(delivery.fee)}, and free on orders of ${formatPrice(delivery.freeAbove)} or more.`,
      },
      {
        question: "Can I change or cancel an order?",
        answer: `You can cancel from your account until it has been packed. To change an order, call us as soon as you can on ${contact.phone} with your order number.`,
      },
    ],
  },
  {
    title: "Prescriptions",
    items: [
      {
        question: "How do I order a prescription medicine?",
        answer: `Open the product and choose “Upload prescription”. Send us a clear photo or PDF and a pharmacist will review it ${prescription.reviewTime}. Once it is approved, you can add the medicine to your cart from its page.`,
      },
      {
        question: "Why can't I add some medicines to my cart?",
        answer:
          "Prescription-only medicines need a pharmacist to check a valid prescription first. This protects you from unsuitable doses and interactions.",
      },
      {
        question: "What makes a prescription valid?",
        answer:
          "It should show the patient's name, the date, the medicine and dose, and the name, registration number and signature of the prescribing doctor.",
      },
    ],
  },
  {
    title: "Returns and refunds",
    items: [
      {
        question: "Can I return a product?",
        answer: `Unopened, non-medicine products can be returned within ${delivery.returnWindowDays} days of delivery. Medicines cannot be returned for safety reasons unless they arrived damaged, expired or incorrect.`,
      },
      {
        question: "What if something arrives damaged?",
        answer: `Please send a photo to ${contact.email} within 48 hours of delivery and we will arrange a replacement or refund.`,
      },
    ],
  },
  {
    title: "Products and advice",
    items: [
      {
        question: "Can I speak to a pharmacist?",
        answer: `Yes. Call ${contact.phone} during opening hours or send a message from the contact page. For emergencies, contact your local emergency services.`,
      },
      {
        question: "Where do your products come from?",
        answer:
          "We buy from manufacturers and authorised distributors, and check batch numbers and expiry dates when stock arrives.",
      },
    ],
  },
];
