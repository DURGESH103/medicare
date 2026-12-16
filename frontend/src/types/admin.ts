/** Answers of the admin API (/api/admin/). Only the dashboard uses these. */
import type { Order, OrderStatus, PrescriptionStatus, SavedAddress } from "./commerce";

export type AccessLevel = "view" | "manage";
export type Access = Record<string, AccessLevel>;
export type PaymentStatus = Order["paymentStatus"];

/** The person signed in to the dashboard. */
export interface Staff {
  id: number;
  fullName: string;
  email: string;
  isSuperuser: boolean;
  access: Access;
  /** Django permissions. They only decide what is shown; the API checks every request again. */
  permissions: string[];
}

export interface Page<T> {
  count: number;
  results: T[];
}

export interface Person {
  id: number;
  fullName: string;
  email: string;
  phone: string;
}

export interface HistoryEntry<Status extends string> {
  id: number;
  status: Status;
  note: string;
  changedBy: string;
  createdAt: string;
}

export interface OrderRow {
  id: number;
  orderNumber: string;
  customer: Person;
  itemCount: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  totalAmount: number;
  createdAt: string;
}

export interface OrderDetail extends OrderRow {
  subtotal: number;
  deliveryFee: number;
  deliveryAddress: Order["deliveryAddress"];
  items: (Omit<Order["items"][number], "canReview"> & { prescription: string })[];
  history: HistoryEntry<OrderStatus>[];
  nextStatuses: OrderStatus[];
}

export interface Payment extends Omit<OrderRow, "itemCount"> {
  paymentReference: string;
  refundable: number;
  refunds: { id: number; amount: number; reason: string; reference: string; createdBy: string; createdAt: string }[];
}

export type StockLevel = "out" | "low" | "ok";

export interface ProductRow {
  id: number;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  packSize: string;
  category: number;
  categoryName: string;
  price: number;
  discountPrice: number | null;
  productImage: string;
  stockQuantity: number;
  stockLevel: StockLevel;
  requiresPrescription: boolean;
  isActive: boolean;
}

export interface ProductDetail extends ProductRow {
  summary: string;
  description: string;
  highlights: string[];
  details: { label: string; value: string }[];
  directions: string;
  safety: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  additionalImages: { id: number; image: string; alt: string }[];
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string;
  imageAlt: string;
  position: number;
  isActive: boolean;
  productCount: number;
}

export interface CustomerRow extends Person {
  isActive: boolean;
  orderCount: number;
  totalSpent: number;
  createdAt: string;
  lastLogin: string | null;
}

export interface CustomerDetail extends CustomerRow {
  addresses: SavedAddress[];
}

export interface PrescriptionRow {
  id: number;
  reference: string;
  status: PrescriptionStatus;
  patientName: string;
  customer: Person;
  product: number | null;
  productName: string;
  createdAt: string;
}

export interface PrescriptionDetail extends PrescriptionRow {
  phone: string;
  notes: string;
  fileName: string;
  isPdf: boolean;
  approvedQuantity: number;
  orderedQuantity: number;
  validUntil: string;
  reviewerNote: string;
  history: HistoryEntry<PrescriptionStatus>[];
}

export interface AdminReview {
  id: number;
  product: number;
  productName: string;
  customer: Person | null;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt: string;
}

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  points?: string[];
}

export interface AdminArticle {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  topic: string;
  image: string;
  imageAlt: string;
  readingMinutes: number;
  sections: ArticleSection[];
  isPublished: boolean;
  position: number;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  topic: string;
  message: string;
  isResolved: boolean;
  createdAt: string;
}

export interface Subscriber {
  id: number;
  email: string;
  createdAt: string;
}

export interface Role {
  id: number;
  name: string;
  access: Access;
}

export interface StaffAccount {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  isActive: boolean;
  isSuperuser: boolean;
  roles: number[];
  extraAccess: Access;
  access: Access;
  createdAt: string;
  lastLogin: string | null;
}

/** Parts are missing when the signed-in person may not see them. */
export interface Dashboard {
  totalOrders?: number;
  pendingOrders?: number;
  ordersByStatus?: { status: OrderStatus; count: number }[];
  recentOrders?: OrderRow[];
  revenue?: number;
  sales?: { date: string; amount: number; orders: number }[];
  totalCustomers?: number;
  totalProducts?: number;
  lowStockCount?: number;
  lowStock?: ProductRow[];
  pendingPrescriptions?: number;
  openMessages?: number;
}
