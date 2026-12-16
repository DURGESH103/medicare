import { AccountShell } from "@/components/account/AccountShell";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="container-page pt-4 pb-12 md:pb-24">
      <div className="hidden pb-5 md:block">
        <Breadcrumbs items={[{ label: "Your account" }]} />
      </div>
      <AccountShell>{children}</AccountShell>
    </div>
  );
}
