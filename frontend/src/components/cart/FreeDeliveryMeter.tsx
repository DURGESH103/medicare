"use client";

import { m } from "framer-motion";
import { formatPrice } from "@/lib/format";
import { useDelivery } from "@/store/cart";

export function FreeDeliveryMeter({ subtotal }: { subtotal: number }) {
  const { freeAbove } = useDelivery();
  const remaining = Math.max(freeAbove - subtotal, 0);
  return (
    <div className="rounded-card bg-brand-50 px-4 py-3">
      <p className="text-sm">
        {remaining > 0 ? (
          <>
            Add <strong>{formatPrice(remaining)}</strong> more for free delivery
          </>
        ) : (
          <strong>Your order has free delivery</strong>
        )}
      </p>
      <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-brand-200">
        <m.div
          className="h-full origin-left rounded-full bg-brand-600"
          initial={false}
          animate={{ scaleX: Math.min(subtotal / freeAbove, 1) }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
