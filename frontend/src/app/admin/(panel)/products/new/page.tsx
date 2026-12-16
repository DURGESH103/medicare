import type { Metadata } from "next";
import { NewProductScreen } from "@/components/admin/screens/products";

export const metadata: Metadata = { title: "Add a product" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <NewProductScreen />;
}
