import type { Metadata } from "next";
import { NewArticleScreen } from "@/components/admin/screens/articles";

export const metadata: Metadata = { title: "Write an article" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <NewArticleScreen />;
}
