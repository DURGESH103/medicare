import type { Metadata } from "next";
import { ArticlesScreen } from "@/components/admin/screens/articles";

export const metadata: Metadata = { title: "Articles" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <ArticlesScreen />;
}
