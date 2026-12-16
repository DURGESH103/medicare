import { Check, X } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { orderLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types/commerce";

const path: OrderStatus[] = ["pending", "confirmed", "packed", "shipped", "delivered"];

/** How far an order on its way has come. The status beside it says the same in words. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const reached = path.indexOf(status);
  if (reached < 0 || status === "delivered") return null;
  return (
    <div aria-hidden className="mt-4 grid grid-cols-5 gap-1.5">
      {path.map((step, index) => (
        <span key={step} className={cn("h-1.5 rounded-full", index <= reached ? "bg-brand-600" : "bg-brand-100")} />
      ))}
    </div>
  );
}

/** Steps the order has been through, and those still to come. */
export function OrderTracking({ order }: { order: Order }) {
  const seen = new Map(order.history.map((step) => [step.status, step]));
  const reached = path.indexOf(order.orderStatus);
  const steps =
    order.orderStatus === "cancelled"
      ? order.history.map(({ status }) => status)
      : path.filter((status, index) => index >= reached || seen.has(status));
  return (
    <ol>
      {steps.map((status, index) => {
        const step = seen.get(status);
        const Icon = status === "cancelled" ? X : Check;
        return (
          <li key={status} aria-current={status === order.orderStatus ? "step" : undefined} className="relative flex gap-3 pb-4 last:pb-0">
            {index < steps.length - 1 && <span aria-hidden className="absolute top-6 bottom-0 left-3 w-px bg-ink-300" />}
            <span
              aria-hidden
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full",
                step ? "bg-brand-600 text-white" : "bg-white ring-1 ring-line-strong ring-inset",
              )}
            >
              {step && <Icon className="size-3.5" strokeWidth={3} />}
            </span>
            <div className="text-sm">
              <p className={step ? "font-semibold" : "text-ink-600"}>
                {orderLabels[status]}
                {!step && <span className="sr-only">, not yet</span>}
              </p>
              {step && <p className="text-ink-600">{formatDateTime(step.createdAt)}</p>}
              {step?.note && <p className="mt-0.5">{step.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
