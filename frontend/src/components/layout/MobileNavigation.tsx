"use client";

import { Heart, House, LayoutGrid, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { useUser } from "@/store/account";
import { useWishlist } from "@/store/wishlist";
import { CountBadge } from "./CountBadge";

/** Product and checkout pages use this space for their own action bar. */
const hiddenOn = ["/product/", "/checkout"];

/** Thumb-reach tab bar for phones and tablets. */
export function MobileNavigation() {
  const pathname = usePathname();
  const user = useUser();
  const saved = useWishlist().length;

  if (hiddenOn.some((prefix) => pathname.startsWith(prefix))) return null;

  const tabs = [
    { href: "/", label: "Home", icon: House },
    { href: "/shop", label: "Shop", icon: Store },
    { href: "/categories", label: "Categories", icon: LayoutGrid },
    { href: "/wishlist", label: "Wishlist", icon: Heart, count: saved },
    { href: user ? "/account" : "/login", label: "Account", icon: UserRound },
  ];

  return (
    <nav
      aria-label="Tab bar"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {tabs.map(({ href, label, icon: Icon, count = 0 }) => {
          const active = isActive(pathname, href);
          return (
            <li key={label}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium",
                  active ? "text-brand-700" : "text-ink-600",
                )}
              >
                <span className={cn("relative grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-brand-100")}>
                  <Icon aria-hidden className="size-5" />
                  <CountBadge count={count} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
