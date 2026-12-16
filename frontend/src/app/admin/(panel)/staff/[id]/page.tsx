import type { Metadata } from "next";
import { StaffScreen } from "@/components/admin/screens/staff";

export const metadata: Metadata = { title: "Staff member" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <StaffScreen />;
}
