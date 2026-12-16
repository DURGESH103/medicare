/** Signing in and out, and everything that has to happen around it. */
import { fetchProfile, registerAccount, signIn, signOutRemote } from "@/lib/api/actions";
import { http } from "@/lib/api/http";
import type { User } from "@/types/commerce";
import { account, isSignedIn } from "./account";
import { cart } from "./cart";
import { toast } from "./toast";
import { wishlist } from "./wishlist";

async function start(user: User) {
  account.setUser(user);
  await Promise.all([cart.merge(), wishlist.merge()]);
}

/** Leaves nothing personal behind, in case the device is shared. */
function forget() {
  account.clear();
  cart.reset();
  wishlist.reset();
}

http.onExpired(() => {
  if (!isSignedIn()) return;
  forget();
  toast.show("Your session has ended. Please sign in again.");
});

export const session = {
  signIn: async (credentials: Parameters<typeof signIn>[0]) => start(await signIn(credentials)),
  register: async (details: Parameters<typeof registerAccount>[0]) => start(await registerAccount(details)),
  /** Throws when the server cannot be reached, because the session would still be open. */
  async signOut() {
    await cart.settled();
    await signOutRemote();
    forget();
  },
  forget,
  /** Brings the browser's copy up to date when the site is opened. */
  async restore() {
    // Saved by the earlier demo, which kept orders in the browser.
    ["user", "cart", "wishlist", "orders", "prescriptions"].forEach((key) => localStorage.removeItem(`pharmacy-${key}`));
    if (!isSignedIn()) return;
    try {
      account.setUser(await fetchProfile());
      await Promise.all([cart.refresh(), wishlist.refresh()]);
    } catch {
      // Offline, or signed out by http.onExpired.
    }
  },
};
