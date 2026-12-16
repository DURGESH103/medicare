import { FileText, LayoutDashboard, Package, UserRound } from "lucide-react";

export const mainNav = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export const helpNav = [
  { href: "/prescription", label: "Upload prescription" },
  { href: "/wellness", label: "Health & wellness" },
  { href: "/faq", label: "FAQ" },
  { href: "/shipping-returns", label: "Shipping & returns" },
];

/** Pages of the customer's account. */
export const accountNav = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/prescriptions", label: "Prescriptions", icon: FileText },
  { href: "/account/profile", label: "Profile", icon: UserRound },
];

export const policyNav = [
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms & conditions" },
  { href: "/shipping-returns", label: "Shipping & returns" },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
