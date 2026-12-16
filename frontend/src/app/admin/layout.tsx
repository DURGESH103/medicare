import type { Metadata } from "next";
import { AdminToaster } from "@/components/admin/AdminShell";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: { default: `${siteConfig.name} admin`, template: `%s | ${siteConfig.name} admin` },
  robots: { index: false, follow: false },
};

/** Picks the theme before anything is drawn, so a dark page never flashes white. */
const themeScript = `(function (root) {
  var theme;
  try { theme = localStorage.getItem("pharmacy-admin-theme"); } catch (e) {}
  root.dataset.theme = theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
})(document.currentScript.parentElement)`;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="admin flex-1" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      {children}
      <AdminToaster />
    </div>
  );
}
