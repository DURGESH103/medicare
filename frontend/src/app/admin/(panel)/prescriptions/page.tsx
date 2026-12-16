import type { Metadata } from "next";
import { PrescriptionsScreen } from "@/components/admin/screens/prescriptions";

export const metadata: Metadata = { title: "Prescriptions" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <PrescriptionsScreen />;
}
