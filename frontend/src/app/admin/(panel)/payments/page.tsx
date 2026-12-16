import type { Metadata } from "next";
import { PaymentsScreen } from "@/components/admin/screens/payments";

export const metadata: Metadata = { title: "Payments" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <PaymentsScreen />;
}
