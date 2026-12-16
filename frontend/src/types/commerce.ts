import type { PaymentMethodId } from "./site";

/** Product details saved with a cart or wishlist entry. */
export interface ProductSnapshot {
  id: string;
  slug: string;
  name: string;
  brand: string;
  packSize: string;
  price: number;
  compareAtPrice?: number;
  image: string;
  stock: number;
  requiresPrescription: boolean;
  /** Set when this customer holds an approved prescription for the product. */
  prescriptionApproved?: boolean;
}

export interface CartItem extends ProductSnapshot {
  quantity: number;
  /** The cart line in the customer's account. Missing for guests. */
  lineId?: number;
}

export interface Address {
  fullName: string;
  phone: string;
  email: string;
  line1: string;
  line2?: string;
  city: string;
  region: string;
  postalCode: string;
}

/** An address kept in the customer's account. */
export interface SavedAddress extends Omit<Address, "email"> {
  id: number;
  label: string;
  isDefault: boolean;
}

export type OrderStatus = "pending" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";

export interface OrderItem {
  id: number;
  productId: number;
  productSlug: string;
  productName: string;
  productImage: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  /** Delivered, and not reviewed yet. */
  canReview: boolean;
}

export interface Order {
  id: number;
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentMethod: PaymentMethodId;
  paymentStatus: "pending" | "paid" | "failed" | "refunded" | "cancelled";
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  deliveryAddress: Address;
  items: OrderItem[];
  /** What happened to the order, oldest first. */
  history: { status: OrderStatus; note: string; createdAt: string }[];
  canCancel: boolean;
  createdAt: string;
}

export type PrescriptionStatus = "pending" | "approved" | "rejected";

export interface PrescriptionRequest {
  id: number;
  reference: string;
  status: PrescriptionStatus;
  productSlug: string | null;
  productName: string;
  patientName: string;
  fileName: string;
  /** The pharmacist's message to the customer. */
  reviewerNote: string;
  validUntil: string;
  /** Packs that can still be ordered. Zero unless approved and in date. */
  remainingQuantity: number;
  createdAt: string;
}

export interface User {
  fullName: string;
  email: string;
  phone: string;
}
