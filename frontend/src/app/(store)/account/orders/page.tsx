import type { Metadata } from "next";
import { AccountOrders } from "@/components/account/AccountPages";

export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function AccountOrdersPage() {
  return <AccountOrders />;
}
