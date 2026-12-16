import type { Metadata } from "next";
import { ArticleScreen } from "@/components/admin/screens/articles";

export const metadata: Metadata = { title: "Article" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <ArticleScreen />;
}
