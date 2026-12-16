import type { PaymentStatus, StockLevel } from "@/types/admin";
import type { OrderStatus, PrescriptionStatus } from "@/types/commerce";

/** Wording staff see. Customers see the wording in lib/labels.ts. */
export type Tone = "good" | "warn" | "bad" | "info" | "quiet";
export type Label = readonly [text: string, tone: Tone];

export const orderStatus: Record<OrderStatus, Label> = {
  pending: ["Pending", "warn"],
  confirmed: ["Confirmed", "info"],
  packed: ["Packed", "info"],
  shipped: ["Dispatched", "info"],
  delivered: ["Delivered", "good"],
  cancelled: ["Cancelled", "bad"],
};

export const paymentStatus: Record<PaymentStatus, Label> = {
  pending: ["Waiting", "warn"],
  paid: ["Paid", "good"],
  failed: ["Failed", "bad"],
  refunded: ["Refunded", "info"],
  cancelled: ["Not needed", "quiet"],
};

export const prescriptionStatus: Record<PrescriptionStatus, Label> = {
  pending: ["To review", "warn"],
  approved: ["Approved", "good"],
  rejected: ["Rejected", "bad"],
};

export const stockLevel: Record<StockLevel, Label> = {
  out: ["Out of stock", "bad"],
  low: ["Low", "warn"],
  ok: ["Enough", "good"],
};

/** Choices for a filter, from one of the lists above. */
export const optionsOf = (labels: Record<string, Label>) =>
  Object.entries(labels).map(([value, [label]]) => ({ value, label }));
