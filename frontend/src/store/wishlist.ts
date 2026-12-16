/** Kept in the browser for guests, and in the account once signed in. */
import { http } from "@/lib/api/http";
import { toSnapshot, type ApiProductSummary } from "@/lib/api/mappers";
import type { ProductSnapshot } from "@/types/commerce";
import { isSignedIn } from "./account";
import { createPersistentStore, useStore } from "./create-store";
import { isSnapshot } from "./snapshot";
import { createSyncQueue } from "./sync-queue";
import { toast } from "./toast";

const wishlistStore = createPersistentStore<ProductSnapshot[]>("pharmacy-wishlist-v2", [], (raw) =>
  Array.isArray(raw) ? raw.filter(isSnapshot) : [],
);

const fetchWishlist = () => http.get<ApiProductSummary[]>("/wishlist/");
const save = (id: string) => http.post<ApiProductSummary[]>("/wishlist/", { productId: Number(id) });

const queue = createSyncQueue<ApiProductSummary[]>({
  reload: fetchWishlist,
  apply: (products) => isSignedIn() && wishlistStore.set(products.map(toSnapshot)),
  onError: (error) => toast.show(error instanceof Error ? error.message : "Your wishlist could not be updated."),
});

export const wishlist = {
  /** Returns true when the product was added, false when it was removed. */
  toggle(product: ProductSnapshot): boolean {
    const saved = wishlistStore.get().some((item) => item.id === product.id);
    wishlistStore.set((items) =>
      saved ? items.filter((item) => item.id !== product.id) : [...items, product],
    );
    if (isSignedIn()) queue.push(() => (saved ? http.delete(`/wishlist/${product.id}/`) : save(product.id)));
    return !saved;
  },
  /** Empties this browser's copy only. */
  reset: () => wishlistStore.set([]),
  refresh: () => queue.push(fetchWishlist),
  /** Moves what a guest saved into the account they just signed in to. */
  async merge() {
    wishlistStore.get().forEach(({ id }) => queue.push(() => save(id)));
    await queue.push(fetchWishlist);
  },
};

export const useWishlist = () => useStore(wishlistStore);
