import type { Metadata } from "next";
import { AccountPrescriptions } from "@/components/account/AccountPages";

export const metadata: Metadata = { title: "Your prescriptions", robots: { index: false } };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function AccountPrescriptionsPage() {
  return <AccountPrescriptions />;
}
