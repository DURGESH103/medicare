"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { accountNav } from "@/config/navigation";
import { useSignOut } from "@/hooks/useSignOut";
import { cn } from "@/lib/utils";
import { useUser } from "@/store/account";
import { useHydrated } from "@/store/create-store";
import { Avatar } from "./Avatar";
import { SignInPrompt } from "./SignInPrompt";

/**
 * The signed-in frame around every account page. Phones and tablets get tabs
 * that stay under the header; wide screens get a side bar.
 */
export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const user = useUser();
  const signOut = useSignOut();

  if (!hydrated || !user) {
    return (
      <>
        <h1 className="sr-only">Your account</h1>
        {hydrated ? (
          <SignInPrompt next={pathname} title="Sign in to your account" description="See your orders and prescription requests in one place." />
        ) : (
          <div role="status" aria-label="Loading your account" className="skeleton h-72 !rounded-panel" />
        )}
      </>
    );
  }

  return (
    <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-10 xl:gap-14">
      {/* `contents` lets the tabs stay in view for the whole page on small screens. */}
      <div className="contents lg:sticky lg:top-28 lg:block lg:rounded-panel lg:p-3 lg:ring-1 lg:ring-line">
        <div
          className={cn(
            "items-center gap-3.5 rounded-panel bg-brand-50 p-4 lg:flex lg:rounded-card",
            pathname === "/account" ? "flex" : "hidden",
          )}
        >
          <Avatar name={user.fullName} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg leading-snug font-bold">{user.fullName}</p>
            <p className="truncate text-sm text-ink-600">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            aria-label="Sign out"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink-600 ring-1 ring-line ring-inset hover:text-ink-900 lg:hidden"
          >
            <LogOut aria-hidden className="size-5" />
          </button>
        </div>
        <nav
          aria-label="Account"
          className="sticky top-16 z-30 -mx-5 bg-white px-5 py-3 md:mx-0 md:px-0 lg:static lg:pt-3 lg:pb-0"
        >
          <ul className="snap-row rounded-full bg-brand-50 p-1 lg:flex-col lg:gap-1 lg:rounded-none lg:bg-transparent lg:p-0">
            {accountNav.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <li key={href} className="flex-auto">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center justify-center gap-3 rounded-full px-2 text-sm font-semibold -outline-offset-2 max-[22rem]:px-1 max-[22rem]:text-[0.8125rem] transition-colors lg:min-h-12 lg:justify-start lg:rounded-field lg:px-4 lg:text-base",
                      active
                        ? "bg-brand-600 text-white lg:bg-brand-100 lg:text-brand-700"
                        : "text-ink-600 hover:text-ink-900 lg:hover:bg-brand-50",
                    )}
                  >
                    <Icon aria-hidden className="hidden size-5 sm:block" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <button
          type="button"
          onClick={signOut}
          className="mt-2 hidden min-h-12 w-full items-center gap-3 rounded-field px-4 font-semibold text-ink-600 hover:bg-brand-50 hover:text-ink-900 lg:flex"
        >
          <LogOut aria-hidden className="size-5" />
          Sign out
        </button>
      </div>
      <div className="min-w-0 pt-3 lg:pt-0">{children}</div>
    </div>
  );
}
