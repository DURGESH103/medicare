"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, mainNav } from "@/config/navigation";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/catalog";
import { CategoryMenu } from "./CategoryMenu";

export function DesktopNav({ categories }: { categories: Category[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center">
        {mainNav.map(({ href, label }) => {
          const active = isActive(pathname, href);
          if (href === "/categories") return <CategoryMenu key={href} categories={categories} active={active} />;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full px-3.5 font-medium whitespace-nowrap transition-colors hover:text-brand-700",
                  active && "text-brand-700",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
