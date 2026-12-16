"use client";

import { ShoppingBag } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { cartDrawer, useCart, useCartDrawer } from "@/store/cart";
import { CartItems } from "./CartItems";
import { FreeDeliveryMeter } from "./FreeDeliveryMeter";
import { OrderTotals } from "./OrderTotals";

export function CartDrawer() {
  const open = useCartDrawer();
  const { items, count, subtotal, deliveryFee, total, savings } = useCart();
  const { close } = cartDrawer;

  return (
    <Drawer open={open} onClose={close} title={count > 0 ? `Your cart (${count})` : "Your cart"}>
      {items.length === 0 ? (
        <div className="flex-1 overflow-y-auto">
          <EmptyState icon={ShoppingBag} title="Nothing here yet" description="Products you add will show up here.">
            <ButtonLink href="/shop" onClick={close}>
              Browse the shop
            </ButtonLink>
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-4">
            <FreeDeliveryMeter subtotal={subtotal} />
            <CartItems items={items} onNavigate={close} />
          </div>
          <div className="border-t border-line px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <OrderTotals subtotal={subtotal} deliveryFee={deliveryFee} total={total} savings={savings} />
            <div className="mt-4 grid gap-2">
              <ButtonLink href="/checkout" onClick={close}>
                Go to checkout
              </ButtonLink>
              <div className="grid grid-cols-2 gap-2">
                <ButtonLink href="/cart" variant="soft" size="sm" onClick={close}>
                  View cart
                </ButtonLink>
                <Button variant="soft" size="sm" onClick={close}>
                  Keep shopping
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </Drawer>
  );
}
