"use client";

import { ChevronDown, Package } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { OrderTotals } from "@/components/cart/OrderTotals";
import { Button } from "@/components/ui/Button";
import { cancelOrder } from "@/lib/api/actions";
import { errorText } from "@/lib/api/http";
import { formatDate, formatPrice } from "@/lib/format";
import { orderLabels, paymentLabels } from "@/lib/labels";
import { account } from "@/store/account";
import { toast } from "@/store/toast";
import type { Order } from "@/types/commerce";
import { OrderProgress, OrderTracking } from "./OrderTracking";
import { ReviewForm } from "./ReviewForm";
import { card, empty, pills } from "./styles";

const PICTURES = 3;

function statusPill(status: Order["orderStatus"]) {
  if (status === "cancelled") return pills.stopped;
  return status === "delivered" ? pills.done : pills.active;
}

function OrderDetails({ order }: { order: Order }) {
  const { deliveryAddress: to } = order;
  const address = [to.fullName, to.line1, to.line2, `${to.city}, ${to.region} ${to.postalCode}`, to.phone].filter(Boolean);
  return (
    <div className="grid gap-x-12 gap-y-8 border-t border-line pt-5 md:grid-cols-[minmax(0,1fr)_18rem]">
      <div>
        <h3 className="text-lg">Products</h3>
        <ul className="mt-1 divide-y divide-line">
          {order.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="flex-1 basis-40">
                {item.quantity} ×{" "}
                <Link href={`/product/${item.productSlug}`} className="font-semibold underline-offset-2 hover:underline">
                  {item.productName}
                </Link>
              </span>
              <span className="tabular-nums">{formatPrice(item.totalPrice)}</span>
              {item.canReview && <ReviewForm item={item} />}
            </li>
          ))}
        </ul>
        <div className="mt-3 border-t border-line pt-4">
          <OrderTotals subtotal={order.subtotal} deliveryFee={order.deliveryFee} total={order.totalAmount} />
          <p className="mt-2 text-sm text-ink-600">{paymentLabels[order.paymentStatus]}</p>
        </div>
      </div>
      <div className="space-y-8">
        <div>
          <h3 className="mb-3 text-lg">Tracking</h3>
          <OrderTracking order={order} />
        </div>
        <div>
          <h3 className="text-lg">Delivery address</h3>
          <address className="mt-1 text-sm whitespace-pre-line text-ink-600 not-italic">{address.join("\n")}</address>
        </div>
      </div>
    </div>
  );
}

function OrderRow({ order }: { order: Order }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const cancel = async () => {
    if (!window.confirm(`Cancel order ${order.orderNumber}?`)) return;
    setPending(true);
    try {
      account.updateOrder(await cancelOrder(order.id));
      toast.show("Your order is cancelled");
    } catch (error) {
      toast.show(errorText(error));
      await account.loadOrders().catch(() => undefined);
    } finally {
      setPending(false);
    }
  };
  return (
    <li className={card}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold break-words">{order.orderNumber}</p>
          <p className="text-sm text-ink-600">{formatDate(order.createdAt)}</p>
        </div>
        <p className={statusPill(order.orderStatus)}>{orderLabels[order.orderStatus]}</p>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="flex shrink-0 -space-x-3">
          {order.items.slice(0, PICTURES).map((item) => (
            <span key={item.id} className="size-14 overflow-hidden rounded-field bg-surface ring-2 ring-white">
              {item.productImage && <Image src={item.productImage} alt="" width={56} height={56} className="size-full object-cover" />}
            </span>
          ))}
        </div>
        <p className="line-clamp-2 min-w-0 flex-1 text-sm text-ink-600">
          {order.items.map((item) => `${item.quantity} × ${item.productName}`).join(", ")}
        </p>
        <p className="font-display text-lg font-bold tabular-nums">{formatPrice(order.totalAmount)}</p>
      </div>
      <OrderProgress status={order.orderStatus} />
      <div className="mt-4 flex gap-2">
        <Button
          variant="soft"
          size="sm"
          className="flex-1 sm:flex-none"
          aria-expanded={open}
          aria-label={`Details of order ${order.orderNumber}`}
          onClick={() => setOpen(!open)}
        >
          Details
          <ChevronDown aria-hidden className={open ? "size-4 rotate-180" : "size-4"} />
        </Button>
        {order.canCancel && (
          <Button
            variant="secondary"
            size="sm"
            className="flex-1 sm:flex-none"
            pending={pending}
            onClick={cancel}
            aria-label={`Cancel order ${order.orderNumber}`}
          >
            Cancel
          </Button>
        )}
      </div>
      {open && (
        <div className="mt-5">
          <OrderDetails order={order} />
        </div>
      )}
    </li>
  );
}

export function OrderList({ orders, failed }: { orders?: Order[] | null; failed: boolean }) {
  if (!orders) return failed ? null : <div role="status" aria-label="Loading" className="skeleton mt-4 h-44" />;
  if (orders.length === 0) {
    return (
      <p className={empty}>
        <Package aria-hidden className="size-5 shrink-0" /> Orders you place will appear here.
      </p>
    );
  }
  return (
    <ul className="mt-4 space-y-4">
      {orders.map((order) => (
        <OrderRow key={order.id} order={order} />
      ))}
    </ul>
  );
}
