import type { Metadata } from "next";
import { ProductScreen } from "@/components/admin/screens/products";

export const metadata: Metadata = { title: "Product" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <ProductScreen />;
}
