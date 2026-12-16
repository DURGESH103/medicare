import type { Metadata } from "next";
import { InventoryScreen } from "@/components/admin/screens/inventory";

export const metadata: Metadata = { title: "Inventory" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <InventoryScreen />;
}
