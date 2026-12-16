"use client";

import { Boxes, ExternalLink, FileText, LayoutDashboard, Mail, Menu, MessageSquare, Moon, Newspaper, Pill as PillIcon, Settings, ShieldCheck, ShoppingBag, Star, Sun, Tags, Users, Wallet, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { siteConfig } from "@/config/site";
import { errorText } from "@/lib/api/http";
import { cn } from "@/lib/utils";
import { adminSession, useStaff } from "@/store/admin";
import { toast, useToast } from "@/store/toast";
import type { Staff } from "@/types/admin";
import { Card, Waiting } from "./ui";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Module the person needs. Leave out for pages every staff member may open. */
  module?: string;
  superuser?: boolean;
}

const groups: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag, module: "orders" },
      { href: "/admin/payments", label: "Payments", icon: Wallet, module: "payments" },
      { href: "/admin/customers", label: "Customers", icon: Users, module: "customers" },
    ],
  },
  {
    title: "Pharmacy",
    items: [
      { href: "/admin/prescriptions", label: "Prescriptions", icon: FileText, module: "prescriptions" },
      { href: "/admin/products", label: "Products", icon: PillIcon, module: "products" },
      { href: "/admin/categories", label: "Categories", icon: Tags, module: "products" },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes, module: "inventory" },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/admin/reviews", label: "Reviews", icon: Star, module: "reviews" },
      { href: "/admin/articles", label: "Articles", icon: Newspaper, module: "articles" },
      { href: "/admin/messages", label: "Messages", icon: MessageSquare, module: "messages" },
      { href: "/admin/subscribers", label: "Newsletter", icon: Mail, module: "subscribers" },
    ],
  },
  {
    title: "Setup",
    items: [
      { href: "/admin/settings", label: "Pharmacy settings", icon: Settings, module: "settings" },
      { href: "/admin/staff", label: "Staff", icon: ShieldCheck, superuser: true },
    ],
  },
];

const allowed = (staff: Staff, { module, superuser }: NavItem) =>
  superuser ? staff.isSuperuser : !module || module in staff.access;
const covers = (href: string, pathname: string) => pathname === href || pathname.startsWith(`${href}/`);

function Sidebar({ staff, pathname }: { staff: Staff; pathname: string }) {
  const [pending, setPending] = useState(false);
  const signOut = async () => {
    setPending(true);
    try {
      await adminSession.signOut();
    } catch (error) {
      toast.show(errorText(error));
      setPending(false);
    }
  };
  const small = "min-h-9 rounded-lg px-2 text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white";
  return (
    <div className="on-dark flex h-full flex-col bg-a-side text-white">
      <Link href="/admin/dashboard" className="flex min-h-16 items-center gap-2.5 px-5 -outline-offset-4">
        <LogoMark inverse className="size-8" />
        <span className="leading-tight">
          <span className="block font-display text-lg font-extrabold">{siteConfig.name}</span>
          <span className="block text-[0.8125rem] text-white/75">Admin</span>
        </span>
      </Link>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-2">
        {groups.map(({ title, items }) => {
          const visible = items.filter((item) => allowed(staff, item));
          if (visible.length === 0) return null;
          return (
            <div key={title ?? "top"} className="mb-2.5">
              {title && <h2 className="px-3 pb-1 font-sans text-[0.8125rem] font-semibold tracking-normal text-white/65">{title}</h2>}
              <ul>
                {visible.map(({ href, label, icon: Icon }) => {
                  const current = covers(href, pathname);
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "flex min-h-9 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium -outline-offset-2",
                          current ? "bg-brand-600 text-white" : "text-white/85 hover:bg-white/10 hover:text-white",
                        )}
                      >
                        <Icon aria-hidden className="size-[1.125rem] shrink-0" />
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-white/15 px-5 py-3">
        <p className="truncate font-semibold">{staff.fullName}</p>
        <p className="truncate text-sm text-white/75">{staff.email}</p>
        <div className="mt-1 -ml-2 flex gap-1">
          <Link href="/admin/password" className={cn(small, "inline-flex items-center")}>
            Change password
          </Link>
          <button type="button" onClick={signOut} disabled={pending} className={small}>
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

function MobileMenu({ staff, pathname }: { staff: Staff; pathname: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.close(), [pathname]);
  return (
    <>
      <button type="button" aria-label="Open menu" onClick={() => ref.current?.showModal()} className="grid size-11 place-items-center rounded-lg hover:bg-a-raised lg:hidden">
        <Menu aria-hidden className="size-5" />
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        onClick={(event) => {
          // The backdrop, or the page that is already open.
          const target = event.target as Element;
          if (target === event.currentTarget || target.closest("a")) ref.current?.close();
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-transparent backdrop:bg-black/50"
      >
        <Sidebar staff={staff} pathname={pathname} />
        <button type="button" aria-label="Close menu" onClick={() => ref.current?.close()} className="on-dark absolute top-2.5 right-2 grid size-11 place-items-center rounded-lg text-white -outline-offset-4 hover:bg-white/10">
          <X aria-hidden className="size-5" />
        </button>
      </dialog>
    </>
  );
}

const THEME_KEY = "pharmacy-admin-theme";
const themeRoot = () => document.querySelector<HTMLElement>(".admin");

export function ThemeToggle() {
  const [dark, setDark] = useState<boolean>();
  useEffect(() => {
    // Set before the page was drawn, by the script in app/admin/layout.tsx.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only readable in the browser
    setDark(themeRoot()?.dataset.theme === "dark");
  }, []);
  const toggle = () => {
    const theme = dark ? "light" : "dark";
    const root = themeRoot();
    if (root) root.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Storage is blocked; the choice lasts until the page is closed.
    }
    setDark(!dark);
  };
  const Icon = dark ? Sun : Moon;
  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Use the light theme" : "Use the dark theme"} className="grid size-11 place-items-center rounded-lg hover:bg-a-raised">
      <Icon aria-hidden className="size-5" />
    </button>
  );
}

export function AdminToaster() {
  const current = useToast();
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
      {current && <p className="rounded-lg bg-a-text px-5 py-3 text-sm font-semibold text-a-surface shadow-float">{current.message}</p>}
    </div>
  );
}

/** Opens the dashboard only for signed-in staff. Everyone else is sent to /admin/login. */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const staff = useStaff();
  const [error, setError] = useState("");

  const restore = useCallback(() => {
    adminSession.restore().then(
      () => setError(""),
      (problem) => setError(errorText(problem)),
    );
  }, []);
  useEffect(restore, [restore]);

  const signedOut = staff === null;
  useEffect(() => {
    if (signedOut) router.replace(`/admin/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }, [signedOut, router]);

  if (!staff) {
    return (
      <main className="mx-auto w-full max-w-md px-5 py-24">
        <h1 className="sr-only">{siteConfig.name} admin</h1>
        <Waiting error={error} onRetry={restore} className="h-40" />
      </main>
    );
  }

  const page = groups.flatMap(({ items }) => items).find(({ href }) => covers(href, pathname));
  return (
    <>
      <a href="#admin-main" className="sr-only z-50 rounded-lg bg-a-surface px-5 py-3 font-semibold shadow-float focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <aside aria-label="Sidebar" className="fixed inset-y-0 left-0 hidden w-64 lg:block">
        <Sidebar staff={staff} pathname={pathname} />
      </aside>
      <div className="flex min-h-dvh flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex min-h-16 items-center gap-2 border-b border-a-line bg-a-surface px-3 sm:px-6">
          <MobileMenu staff={staff} pathname={pathname} />
          <p className="min-w-0 flex-1 truncate font-semibold">{page?.label ?? "Your account"}</p>
          <a href="/" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-a-raised">
            View store
            <ExternalLink aria-hidden className="size-4" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <ThemeToggle />
        </header>
        <main id="admin-main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8">
          {!page || allowed(staff, page) ? (
            children
          ) : (
            <Card>
              <h1 className="text-2xl">You can&apos;t open this page</h1>
              <p className="mt-2 text-a-muted">Your account does not have access to {page.label.toLowerCase()}. A superuser can give it to you under Staff.</p>
            </Card>
          )}
        </main>
      </div>
    </>
  );
}
