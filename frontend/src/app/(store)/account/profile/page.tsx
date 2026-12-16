import type { Metadata } from "next";
import { AccountProfile } from "@/components/account/AccountPages";

export const metadata: Metadata = { title: "Your profile", robots: { index: false } };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function AccountProfilePage() {
  return <AccountProfile />;
}
