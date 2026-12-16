/**
 * Guests keep their cart in the browser. Once signed in it lives in the
 * customer's account, and this store mirrors it.
 */
import { siteConfig } from "@/config/site";
import { http } from "@/lib/api/http";
import { toCartItems, type ApiCart } from "@/lib/api/mappers";
import { clamp } from "@/lib/utils";
import type { CartItem, ProductSnapshot } from "@/types/commerce";
import { isSignedIn } from "./account";
import { createPersistentStore, createStore, useStore } from "./create-store";
import { isSnapshot } from "./snapshot";
import { createSyncQueue } from "./sync-queue";
import { toast } from "./toast";

export const MAX_QUANTITY = 10;

export const maxQuantityFor = (item: Pick<ProductSnapshot, "stock">) => Math.min(item.stock, MAX_QUANTITY);

/**
 * Drops malformed entries, and prescription-only items a guest could not have
 * added. This keeps the display sensible; Django checks everything again.
 */
function sanitise(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry: unknown) => {
    if (!isSnapshot(entry)) return [];
    const { quantity: rawQuantity, lineId } = entry as CartItem;
    const quantity = Math.floor(Number(rawQuantity));
    if (!Number.isFinite(quantity) || quantity < 1) return [];
    if (Number.isInteger(lineId)) return [{ ...entry, quantity, lineId }];
    if (entry.requiresPrescription || entry.stock < 1) return [];
    return [{ ...entry, quantity: clamp(quantity, 1, maxQuantityFor(entry)) }];
  });
}

const cartStore = createPersistentStore<CartItem[]>("pharmacy-cart-v2", [], sanitise);
const drawerStore = createStore(false);
const deliveryStore = createStore({ fee: siteConfig.delivery.fee, freeAbove: siteConfig.delivery.freeAbove });

/** Cart lines by product, so a product added a moment ago can be changed at once. */
const lineIds = new Map<string, number>();
const remember = (cart: ApiCart) => {
  lineIds.clear();
  cart.items.forEach(({ id, product }) => lineIds.set(String(product.id), id));
  return cart;
};

const fetchCart = async () => remember(await http.get<ApiCart>("/cart/"));

const queue = createSyncQueue<ApiCart>({
  reload: fetchCart,
  apply(cart) {
    if (!isSignedIn()) return;
    cartStore.set(toCartItems(cart));
    deliveryStore.set(cart.delivery);
  },
  onError: (error) => toast.show(error instanceof Error ? error.message : "Your cart could not be updated."),
});

/** Sends a change to one cart line, once its ID is known. */
function changeLine(productId: string, change: (path: string) => Promise<ApiCart>) {
  if (!isSignedIn()) return;
  const known = cartStore.get().find((item) => item.id === productId)?.lineId;
  queue.push(async () => {
    const id = known ?? lineIds.get(productId);
    return id === undefined ? fetchCart() : remember(await change(`/cart/items/${id}/`));
  });
}

const addRemote = async (productId: string, quantity: number) =>
  remember(await http.post<ApiCart>("/cart/add/", { productId: Number(productId), quantity }));

export const cart = {
  /** Returns false when the item cannot be bought without pharmacist approval. */
  add(product: ProductSnapshot, quantity = 1): boolean {
    const signedIn = isSignedIn();
    if (product.stock < 1) return false;
    if (product.requiresPrescription && !(product.prescriptionApproved && signedIn)) return false;
    cartStore.set((items) => {
      const limit = maxQuantityFor(product);
      const existing = items.find((item) => item.id === product.id);
      if (!existing) return [...items, { ...product, quantity: clamp(quantity, 1, limit) }];
      return items.map((item) =>
        item.id === product.id
          ? { ...product, lineId: item.lineId, quantity: clamp(item.quantity + quantity, 1, limit) }
          : item,
      );
    });
    if (signedIn) queue.push(() => addRemote(product.id, quantity));
    return true;
  },
  setQuantity(id: string, quantity: number) {
    const next = Math.max(quantity, 1);
    changeLine(id, (path) => http.patch(path, { quantity: next }));
    cartStore.set((items) => items.map((item) => (item.id === id ? { ...item, quantity: next } : item)));
  },
  remove(id: string) {
    changeLine(id, (path) => http.delete(path));
    cartStore.set((items) => items.filter((item) => item.id !== id));
  },
  /** Empties this browser's copy only. */
  reset() {
    lineIds.clear();
    cartStore.set([]);
  },
  refresh: () => queue.push(fetchCart),
  /** Moves what a guest chose into the account they just signed in to. */
  async merge() {
    for (const item of cartStore.get().filter(({ lineId }) => lineId === undefined)) {
      queue.push(() => addRemote(item.id, item.quantity));
    }
    await queue.push(fetchCart);
  },
  /** Resolves when the account's cart matches what is on screen. */
  settled: queue.settled,
};

export const cartDrawer = {
  open: () => drawerStore.set(true),
  close: () => drawerStore.set(false),
};

export const useCartDrawer = () => useStore(drawerStore);
export const useDelivery = () => useStore(deliveryStore);

/** Totals for display. Django works out the amounts that are charged. */
export function useCart() {
  const items = useStore(cartStore);
  const { fee, freeAbove } = useDelivery();
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const savings = items.reduce(
    (sum, item) => sum + Math.max((item.compareAtPrice ?? item.price) - item.price, 0) * item.quantity,
    0,
  );
  const deliveryFee = items.length === 0 || subtotal >= freeAbove ? 0 : fee;
  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    savings,
    deliveryFee,
    total: subtotal + deliveryFee,
  };
}
