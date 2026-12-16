"use client";

import { useState } from "react";
import { QuantitySelector } from "@/components/ui/QuantitySelector";
import { formatPrice } from "@/lib/format";
import { maxQuantityFor } from "@/store/cart";
import type { ProductSnapshot } from "@/types/commerce";
import { AddToCartButton } from "./AddToCartButton";

/** Quantity and add-to-cart. Pinned to the bottom of the screen on phones. */
export function PurchasePanel({ product }: { product: ProductSnapshot }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <div className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:border-t max-lg:border-line max-lg:bg-white max-lg:px-5 max-lg:pt-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        {product.stock > 0 && (
          <QuantitySelector value={quantity} max={maxQuantityFor(product)} onChange={setQuantity} label={product.name} size="lg" />
        )}
        <AddToCartButton product={product} quantity={quantity} size="md" variant="primary" className="flex-1 !px-3" />
      </div>
      {quantity > 1 && (
        <p className="mt-3 hidden text-sm text-ink-600 lg:block">
          {quantity} × {formatPrice(product.price)} = <strong>{formatPrice(quantity * product.price)}</strong>
        </p>
      )}
    </div>
  );
}
