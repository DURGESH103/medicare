"use client";

import { Heart, UserRound } from "lucide-react";
import Link from "next/link";
import { pluralise } from "@/lib/format";
import { useUser } from "@/store/account";
import { useWishlist } from "@/store/wishlist";
import { CartButton } from "./CartButton";
import { CountBadge } from "./CountBadge";

const iconLink = "relative hidden size-11 place-items-center rounded-full hover:bg-brand-100 lg:grid";

export function HeaderActions() {
  const user = useUser();
  const saved = useWishlist().length;
  return (
    <div className="flex items-center gap-1">
      <Link href={user ? "/account" : "/login"} aria-label={user ? "Your account" : "Sign in"} className={iconLink}>
        <UserRound aria-hidden className="size-[1.375rem]" />
      </Link>
      <Link href="/wishlist" aria-label={`Wishlist, ${pluralise(saved, "item")}`} className={iconLink}>
        <Heart aria-hidden className="size-[1.375rem]" />
        <CountBadge count={saved} />
      </Link>
      <CartButton />
    </div>
  );
}
