"use client";

import { ShoppingBag } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { siteConfig } from "@/config/site";
import { useCart } from "@/store/cart";
import { useHydrated } from "@/store/create-store";
import { CartItems } from "./CartItems";
import { FreeDeliveryMeter } from "./FreeDeliveryMeter";
import { OrderTotals } from "./OrderTotals";

export function CartView() {
  const hydrated = useHydrated();
  const { items, subtotal, deliveryFee, total, savings } = useCart();

  if (!hydrated) return <div role="status" aria-label="Loading your cart" className="skeleton h-80 !rounded-panel" />;

  if (items.length === 0) {
    return (
      <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Products you add are saved here, even if you close the page.">
        <ButtonLink href="/shop">Browse the shop</ButtonLink>
        <ButtonLink href="/wishlist" variant="secondary">
          View wishlist
        </ButtonLink>
      </EmptyState>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
      <section aria-label="Items in your cart" className="border-y border-line">
        <CartItems items={items} size="lg" />
      </section>
      <section aria-labelledby="summary-heading" className="self-start rounded-panel bg-surface p-5 ring-1 ring-line md:p-7 lg:sticky lg:top-28">
        <h2 id="summary-heading" className="mb-4 text-2xl">
          Order summary
        </h2>
        <FreeDeliveryMeter subtotal={subtotal} />
        <div className="mt-5">
          <OrderTotals subtotal={subtotal} deliveryFee={deliveryFee} total={total} savings={savings} />
        </div>
        <ButtonLink href="/checkout" size="lg" className="mt-6 w-full">
          Go to checkout
        </ButtonLink>
        <p className="mt-4 text-center text-sm text-ink-600">
          Delivered in {siteConfig.delivery.estimate}. Prices include all taxes.
        </p>
      </section>
    </div>
  );
}
