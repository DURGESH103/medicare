import type { Metadata } from "next";
import { PolicyPage, type PolicySection } from "@/components/ui/PolicyPage";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Terms & conditions", description: "The terms that apply when you use this website and place an order." };

const { legalName, registration, contact } = siteConfig;
const licence = registration ? ` (${registration.label.toLowerCase()} ${registration.number})` : "";

const sections: PolicySection[] = [
  {
    title: "Who we are",
    paragraphs: [
      `This website is run by ${legalName}${licence}, ${contact.address.city}, ${contact.address.country}.`,
    ],
  },
  {
    title: "Placing an order",
    paragraphs: [
      "An order is accepted when we confirm it. We may decline or cancel an order if a product is unavailable, a price is clearly wrong, or supplying it would not be safe. If you have already paid, we refund you in full.",
    ],
  },
  {
    title: "Prescription medicines",
    paragraphs: ["Prescription-only medicines cannot be bought directly from this website."],
    points: [
      "You must send a valid prescription issued to the patient",
      "A pharmacist must approve it before anything is dispensed",
      "We may contact the prescriber to confirm details",
      "False or altered prescriptions will be refused and may be reported",
    ],
  },
  {
    title: "Prices and payment",
    paragraphs: ["Prices include applicable taxes. Delivery is shown separately before you place your order."],
  },
  {
    title: "Health information",
    paragraphs: [
      "Articles and product descriptions are general information. They do not replace advice from a doctor or pharmacist who knows your situation. Always read the label and leaflet.",
    ],
  },
  {
    title: "Your account",
    paragraphs: ["Keep your password private and tell us if you think someone else has used your account."],
  },
];

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms & conditions"
      description="The terms that apply when you use this website and place an order."
      sections={sections}
    />
  );
}
