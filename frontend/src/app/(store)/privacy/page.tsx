import type { Metadata } from "next";
import { PolicyPage, type PolicySection } from "@/components/ui/PolicyPage";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Privacy policy", description: "What we collect, why, and the choices you have." };

const { legalName, contact } = siteConfig;

const sections: PolicySection[] = [
  {
    title: "What we collect",
    paragraphs: [`${legalName} collects only what is needed to serve you:`],
    points: [
      "Contact and delivery details you give us when you order",
      "Order history and messages you send us",
      "Prescriptions you upload, which are health information and handled with extra care",
      "Your email address, if you join our newsletter",
    ],
  },
  {
    title: "How we use it",
    paragraphs: [
      "We use your details to process and deliver orders, check prescriptions, answer questions and meet our legal duties as a pharmacy. We do not sell your information.",
    ],
  },
  {
    title: "Who sees it",
    paragraphs: [
      "Prescriptions are seen only by pharmacy staff who need them. Delivery partners receive your name, address and phone number, never what is inside the parcel. Payment details go directly to the payment provider.",
    ],
  },
  {
    title: "Saved on your device",
    paragraphs: [
      "Your cart and wishlist are saved in your browser so they are there when you return. When you sign in they are saved to your account instead, and signing out clears them from the device. We use essential cookies to keep you signed in.",
    ],
  },
  {
    title: "How long we keep it",
    paragraphs: ["We keep order and prescription records for as long as pharmacy and tax law requires, then delete them."],
  },
  {
    title: "Your choices",
    paragraphs: [
      `You can ask for a copy of your information, correct it, or ask us to delete what we are not legally required to keep. Write to ${contact.email}.`,
    ],
  },
];

export default function PrivacyPage() {
  return <PolicyPage title="Privacy policy" description="What we collect, why, and the choices you have." sections={sections} />;
}
