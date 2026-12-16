import type { Metadata } from "next";
import { OrdersScreen } from "@/components/admin/screens/orders";

export const metadata: Metadata = { title: "Orders" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <OrdersScreen />;
}
