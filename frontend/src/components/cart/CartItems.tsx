"use client";

import { AnimatePresence, m } from "framer-motion";
import type { CartItem } from "@/types/commerce";
import { CartLine } from "./CartLine";

interface CartItemsProps {
  items: CartItem[];
  onNavigate?: () => void;
  size?: "sm" | "lg";
}

export function CartItems({ items, onNavigate, size }: CartItemsProps) {
  return (
    <ul className="divide-y divide-line">
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <m.li
            key={item.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24 }}
            className="overflow-hidden"
          >
            <CartLine item={item} onNavigate={onNavigate} size={size} />
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
