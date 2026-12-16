import type { Metadata } from "next";
import { MessagesScreen } from "@/components/admin/screens/content";

export const metadata: Metadata = { title: "Messages" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <MessagesScreen />;
}
