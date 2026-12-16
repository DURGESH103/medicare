import type { Metadata } from "next";
import { StaffListScreen } from "@/components/admin/screens/staff";

export const metadata: Metadata = { title: "Staff" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <StaffListScreen />;
}
