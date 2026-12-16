import type { Metadata } from "next";
import { SettingsScreen } from "@/components/admin/screens/settings";

export const metadata: Metadata = { title: "Pharmacy settings" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <SettingsScreen />;
}
