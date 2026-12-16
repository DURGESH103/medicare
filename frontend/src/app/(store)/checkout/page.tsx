import type { Metadata } from "next";
import { CheckoutForm } from "@/components/forms/CheckoutForm";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <>
      <PageHeader title="Checkout" />
      <div className="container-page pb-16 md:pb-24">
        <CheckoutForm />
      </div>
    </>
  );
}
