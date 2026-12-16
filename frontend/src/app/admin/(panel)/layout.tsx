import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

/** Pages read the address, such as an order's ID or the filters, so they are drawn in the browser. */
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
