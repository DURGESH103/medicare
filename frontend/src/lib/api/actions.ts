/** Customer actions, called from client components. */
import type { Paginated } from "@/types/catalog";
import type { Address, Order, PrescriptionRequest, SavedAddress, User } from "@/types/commerce";
import type { PaymentMethodId } from "@/types/site";
import { http } from "./http";
import { toOrder } from "./mappers";

// Account

export const signIn = (credentials: { email: string; password: string }) =>
  http.post<User>("/accounts/login/", credentials);

export const registerAccount = (details: { fullName: string; email: string; password: string }) =>
  http.post<User>("/accounts/register/", details);

export const signOutRemote = () => http.post<void>("/accounts/logout/");

export const fetchProfile = () => http.get<User>("/accounts/profile/");

export const updateProfile = (changes: { fullName: string; phone: string }) =>
  http.patch<User>("/accounts/profile/", changes);

export const requestPasswordReset = (email: string) => http.post<void>("/accounts/password-reset/", { email });

export const confirmPasswordReset = (details: { uid: string; token: string; password: string }) =>
  http.post<void>("/accounts/password-reset/confirm/", details);

export const fetchAddresses = () => http.get<SavedAddress[]>("/accounts/addresses/");

export type AddressInput = Omit<SavedAddress, "id">;

export const saveAddress = (address: Partial<AddressInput>, id?: number) =>
  id === undefined
    ? http.post<SavedAddress>("/accounts/addresses/", address)
    : http.patch<SavedAddress>(`/accounts/addresses/${id}/`, address);

export const deleteAddress = (id: number) => http.delete<void>(`/accounts/addresses/${id}/`);

// Orders

export async function fetchOrders(): Promise<Order[]> {
  return (await http.get<Paginated<Order>>("/orders/?page_size=100")).results.map(toOrder);
}

/**
 * Orders the cart saved in the customer's account. Django works out the prices;
 * `expectedTotal` only lets it stop if they changed since the page was shown.
 */
export async function placeOrder(order: {
  deliveryAddress: Address;
  paymentMethod: PaymentMethodId;
  expectedTotal: number;
}): Promise<Order> {
  return toOrder(await http.post<Order>("/orders/checkout/", order));
}

export async function cancelOrder(id: number): Promise<Order> {
  return toOrder(await http.post<Order>(`/orders/${id}/cancel/`));
}

export const submitReview = (productId: number, review: { rating: number; comment: string }) =>
  http.post<void>(`/products/${productId}/reviews/`, review);

// Prescriptions

export async function fetchPrescriptions(): Promise<PrescriptionRequest[]> {
  return (await http.get<Paginated<PrescriptionRequest>>("/prescriptions/?page_size=100")).results;
}

export function submitPrescription(input: {
  patientName: string;
  phone: string;
  notes: string;
  productSlug?: string;
  file: File;
}): Promise<PrescriptionRequest> {
  const body = new FormData();
  body.set("patient_name", input.patientName);
  body.set("phone", input.phone);
  body.set("notes", input.notes);
  body.set("product_slug", input.productSlug ?? "");
  body.set("file", input.file);
  return http.post("/prescriptions/", body);
}

// Messages

export const subscribeToNewsletter = (email: string) => http.post<void>("/newsletter/", { email });

export const sendContactMessage = (message: { name: string; email: string; topic: string; message: string }) =>
  http.post<void>("/contact/", message);
