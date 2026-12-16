/**
 * Who is signed in, and their orders and prescriptions. Only the name, email
 * and phone are kept in the browser; the session itself is an HttpOnly cookie.
 */
import { fetchOrders, fetchPrescriptions } from "@/lib/api/actions";
import type { Order, PrescriptionRequest, User } from "@/types/commerce";
import { createPersistentStore, createStore, useStore } from "./create-store";

const userStore = createPersistentStore<User | null>("pharmacy-user-v2", null, (raw) => {
  const user = raw as Partial<User> | null;
  return typeof user?.fullName === "string" && typeof user.email === "string"
    ? { fullName: user.fullName, email: user.email, phone: String(user.phone ?? "") }
    : null;
});

/** `null` until loaded. */
const orderStore = createStore<Order[] | null>(null);
const prescriptionStore = createStore<PrescriptionRequest[] | null>(null);

export const isSignedIn = () => userStore.get() !== null;

export const account = {
  setUser: ({ fullName, email, phone }: User) => userStore.set({ fullName, email, phone }),
  clear() {
    userStore.set(null);
    orderStore.set(null);
    prescriptionStore.set(null);
  },
  loadOrders: async () => orderStore.set(await fetchOrders()),
  loadPrescriptions: async () => prescriptionStore.set(await fetchPrescriptions()),
  updateOrder: (order: Order) =>
    orderStore.set((orders) => orders?.map((item) => (item.id === order.id ? order : item)) ?? null),
};

export const useUser = () => useStore(userStore);
export const useOrders = () => useStore(orderStore);
export const usePrescriptions = () => useStore(prescriptionStore);
