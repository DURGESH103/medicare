"use client";

import { Check, ShoppingBag } from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cart, cartDrawer } from "@/store/cart";
import { toast } from "@/store/toast";
import type { ProductSnapshot } from "@/types/commerce";

interface AddToCartButtonProps {
  product: ProductSnapshot;
  quantity?: number;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "soft";
  className?: string;
}

const FEEDBACK_MS = 1600;

export function AddToCartButton({ product, quantity = 1, size = "sm", variant = "soft", className }: AddToCartButtonProps) {
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (product.stock < 1) {
    return (
      <Button size={size} variant="secondary" disabled className={className}>
        Out of stock
      </Button>
    );
  }

  const onClick = () => {
    if (!cart.add(product, quantity)) return;
    toast.show(`${product.name} added`, { label: "View cart", onClick: cartDrawer.open });
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), FEEDBACK_MS);
  };

  const Icon = added ? Check : ShoppingBag;
  return (
    <Button size={size} variant={added ? "primary" : variant} onClick={onClick} className={className} aria-label={`Add ${product.name} to cart`}>
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={String(added)}
          className="inline-flex items-center gap-2"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.14 }}
        >
          <Icon aria-hidden className="size-4" />
          {added ? "Added" : "Add to cart"}
        </m.span>
      </AnimatePresence>
    </Button>
  );
}
