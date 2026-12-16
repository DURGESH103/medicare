import type { Metadata } from "next";
import { CustomersScreen } from "@/components/admin/screens/customers";

export const metadata: Metadata = { title: "Customers" };

/** Shown only after signing in, so there is nothing to prepare in advance. */
export const instant = false;

export default function Page() {
  return <CustomersScreen />;
}
