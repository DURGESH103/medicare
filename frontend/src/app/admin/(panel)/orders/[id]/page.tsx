import type { Metadata } from "next";
import { OrderScreen } from "@/components/admin/screens/orders";

export const metadata: Metadata = { title: "Order" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <OrderScreen />;
}
