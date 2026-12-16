"use client";

import { ShoppingBag } from "lucide-react";
import { m } from "framer-motion";
import { pluralise } from "@/lib/format";
import { cartDrawer, useCart } from "@/store/cart";
import { CountBadge } from "./CountBadge";

export function CartButton() {
  const { count } = useCart();
  return (
    <button
      type="button"
      onClick={cartDrawer.open}
      aria-label={`Open cart, ${pluralise(count, "item")}`}
      aria-haspopup="dialog"
      className="relative grid size-11 place-items-center rounded-full hover:bg-brand-100"
    >
      {/* Re-keying on count replays the bump whenever something is added. */}
      <m.span key={count} initial={count > 0 ? { scale: 0.8 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
        <ShoppingBag aria-hidden className="size-[1.375rem]" />
      </m.span>
      <CountBadge count={count} />
    </button>
  );
}
