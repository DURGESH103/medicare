import type { Metadata } from "next";
import { ProductsScreen } from "@/components/admin/screens/products";

export const metadata: Metadata = { title: "Products" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <ProductsScreen />;
}
