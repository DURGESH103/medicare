"use client";

import { Heart } from "lucide-react";
import { m } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "@/store/toast";
import { useWishlist, wishlist } from "@/store/wishlist";
import type { ProductSnapshot } from "@/types/commerce";

export function WishlistButton({ product, className }: { product: ProductSnapshot; className?: string }) {
  const saved = useWishlist().some((item) => item.id === product.id);
  return (
    <m.button
      type="button"
      whileTap={{ scale: 0.85 }}
      aria-pressed={saved}
      aria-label={`Save ${product.name} to wishlist`}
      onClick={() => toast.show(wishlist.toggle(product) ? "Saved to your wishlist" : "Removed from your wishlist")}
      className={cn("grid size-11 place-items-center rounded-full bg-white transition-colors hover:bg-brand-100", className)}
    >
      <Heart aria-hidden className={cn("size-5 transition-colors", saved ? "fill-brand-600 text-brand-600" : "text-ink-900")} />
    </m.button>
  );
}
