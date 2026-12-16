import type { Order, OrderStatus } from "@/types/commerce";

/** Wording customers see. */
export const orderLabels: Record<OrderStatus, string> = {
  pending: "Received",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const paymentLabels: Record<Order["paymentStatus"], string> = {
  pending: "To pay on delivery",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
  cancelled: "Nothing to pay",
};
