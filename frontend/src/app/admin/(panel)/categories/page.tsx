import type { Metadata } from "next";
import { CategoriesScreen } from "@/components/admin/screens/categories";

export const metadata: Metadata = { title: "Categories" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <CategoriesScreen />;
}
