import type { Metadata } from "next";
import { AccountOverview } from "@/components/account/AccountPages";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function AccountOverviewPage() {
  return <AccountOverview />;
}
