"use client";

import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  Download,
  FileUp,
  Heart,
  House,
  Info,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Phone,
  Store,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { m } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/account/Avatar";
import { ButtonLink } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { Logo } from "@/components/ui/Logo";
import { accountNav, helpNav, isActive, mainNav } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { useSignOut } from "@/hooks/useSignOut";
import { phoneHref } from "@/lib/format";
import { hiddenInApp } from "@/lib/install-app";
import { cn } from "@/lib/utils";
import { useUser } from "@/store/account";
import { install } from "@/store/install";

interface MenuLink {
  href: string;
  label: string;
  icon?: LucideIcon;
}

const icons: Record<string, LucideIcon> = {
  "/": House,
  "/shop": Store,
  "/categories": LayoutGrid,
  "/prescription": FileUp,
  "/about": Info,
  "/contact": Mail,
  "/wellness": BookOpen,
  "/faq": CircleHelp,
  "/shipping-returns": Truck,
};

/** Links for buying come first; everything else in the navigation follows under help. */
const buying = ["/", "/shop", "/categories", "/prescription"];
const siteLinks: MenuLink[] = [...mainNav, ...helpNav];
const shopLinks = siteLinks.filter(({ href }) => buying.includes(href));
const helpLinks = siteLinks.filter(({ href }) => !buying.includes(href));
/** The overview is behind the customer's name. */
const accountLinks: MenuLink[] = [
  ...accountNav.filter(({ href }) => href !== "/account"),
  { href: "/wishlist", label: "Wishlist", icon: Heart },
];

const item = "flex min-h-12 w-full items-center gap-3.5 rounded-field px-3 text-left font-semibold transition-colors";

function MenuGroup({ title, links, onNavigate }: { title: string; links: MenuLink[]; onNavigate: () => void }) {
  const pathname = usePathname();
  return (
    <section aria-label={title}>
      <h3 className="px-3 pb-1 font-sans text-sm font-medium text-ink-600">{title}</h3>
      <ul>
        {links.map(({ href, label, icon }) => {
          const Icon = icon ?? icons[href] ?? ChevronRight;
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(item, active ? "bg-brand-100 text-brand-700" : "hover:bg-brand-50 active:bg-brand-100")}
              >
                <Icon aria-hidden className={cn("size-5 shrink-0", active ? "text-brand-700" : "text-ink-600")} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function MenuContent({ close }: { close: () => void }) {
  const user = useUser();
  const signOut = useSignOut();
  return (
    <>
      <m.nav
        aria-label="Mobile"
        className="flex-1 space-y-5 overflow-y-auto overscroll-contain p-3 pb-6"
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.08, duration: 0.25 }}
      >
        {user ? (
          <Link href="/account" onClick={close} className="flex items-center gap-3.5 rounded-card bg-brand-50 p-4 active:bg-brand-100">
            <Avatar name={user.fullName} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-lg leading-snug font-bold">{user.fullName}</span>
              <span className="block text-sm text-ink-600">View your account</span>
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-brand-700" />
          </Link>
        ) : (
          <div className="rounded-card bg-brand-50 p-4">
            <p className="font-display text-lg font-bold">Welcome</p>
            <p className="text-sm text-ink-600">Sign in to track orders and prescriptions.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <ButtonLink href="/login" onClick={close} size="sm">
                Sign in
              </ButtonLink>
              <ButtonLink href="/register" onClick={close} variant="secondary" size="sm">
                Create account
              </ButtonLink>
            </div>
          </div>
        )}
        <MenuGroup title="Shop" links={shopLinks} onNavigate={close} />
        {user && <MenuGroup title="Your account" links={accountLinks} onNavigate={close} />}
        <MenuGroup title="Help and information" links={helpLinks} onNavigate={close} />
        <div className={cn("border-t border-line pt-3", !user && hiddenInApp)}>
          <button
            type="button"
            className={cn(item, "hover:bg-brand-50 active:bg-brand-100", hiddenInApp)}
            onClick={() => {
              close();
              void install.start();
            }}
          >
            <Download aria-hidden className="size-5 shrink-0 text-ink-600" />
            Install the app
          </button>
          {user && (
            <button
              type="button"
              className={cn(item, "text-ink-600 hover:bg-brand-50 active:bg-brand-100")}
              onClick={() => {
                close();
                void signOut();
              }}
            >
              <LogOut aria-hidden className="size-5 shrink-0" />
              Sign out
            </button>
          )}
        </div>
      </m.nav>
      <a
        href={phoneHref}
        className="flex items-center gap-3.5 border-t border-line bg-white px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
          <Phone aria-hidden className="size-5" />
        </span>
        <span>
          <span className="block text-sm text-ink-600">Talk to a pharmacist</span>
          <span className="font-semibold tabular-nums">{siteConfig.contact.phone}</span>
        </span>
      </a>
    </>
  );
}

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="-ml-2.5 grid size-11 place-items-center rounded-full hover:bg-brand-100"
      >
        <Menu aria-hidden className="size-6" />
      </button>
      <Drawer
        open={open}
        onClose={close}
        title="Menu"
        side="left"
        header={
          <>
            <h2 className="sr-only">Menu</h2>
            <Logo />
          </>
        }
      >
        <MenuContent close={close} />
      </Drawer>
    </div>
  );
}
