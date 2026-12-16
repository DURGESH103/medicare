import type { Metadata } from "next";
import { DashboardScreen } from "@/components/admin/screens/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <DashboardScreen />;
}
