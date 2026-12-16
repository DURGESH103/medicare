import type { Metadata } from "next";
import { PrescriptionScreen } from "@/components/admin/screens/prescriptions";

export const metadata: Metadata = { title: "Prescription" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <PrescriptionScreen />;
}
