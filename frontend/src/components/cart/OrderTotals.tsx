import { formatPrice } from "@/lib/format";

interface OrderTotalsProps {
  subtotal: number;
  deliveryFee: number;
  total: number;
  savings?: number;
}

export function OrderTotals({ subtotal, deliveryFee, total, savings = 0 }: OrderTotalsProps) {
  return (
    <>
      <dl className="space-y-2.5 tabular-nums [&>div]:flex [&>div]:justify-between [&_dt]:text-ink-600">
        <div>
          <dt>Subtotal</dt>
          <dd className="font-semibold">{formatPrice(subtotal)}</dd>
        </div>
        <div>
          <dt>Delivery fee</dt>
          <dd className="font-semibold">{deliveryFee === 0 ? "Free" : formatPrice(deliveryFee)}</dd>
        </div>
        <div className="items-baseline border-t border-line pt-3">
          <dt className="!text-ink-900 font-semibold">Total</dt>
          <dd className="font-display text-2xl font-bold">{formatPrice(total)}</dd>
        </div>
      </dl>
      {savings > 0 && <p className="mt-2.5 text-sm font-semibold text-brand-700">You save {formatPrice(savings)} on this order</p>}
    </>
  );
}
