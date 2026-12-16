/** Who is signed in to the dashboard. Nothing about them is saved in the browser. */
import { adminHttp } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/http";
import type { Staff } from "@/types/admin";
import { createStore, useStore } from "./create-store";

/** Undefined until the server has answered, null when nobody is signed in. */
const staffStore = createStore<Staff | null | undefined>(undefined);

adminHttp.onExpired(() => staffStore.set(null));

export const adminSession = {
  async signIn(credentials: { email: string; password: string }) {
    staffStore.set(await adminHttp.post<Staff>("/admin/auth/login/", credentials));
  },
  /** Asks the server who is signed in. Throws only when it cannot be reached. */
  async restore() {
    try {
      staffStore.set(await adminHttp.get<Staff>("/admin/auth/me/"));
    } catch (error) {
      if (!(error instanceof ApiError) || ![401, 403].includes(error.status)) throw error;
      staffStore.set(null);
    }
  },
  async signOut() {
    await adminHttp.post("/admin/auth/logout/");
    // A full page load, so nothing that was on screen stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- on purpose, see above
    window.location.assign("/admin/login");
  },
};

export const useStaff = () => useStore(staffStore);

/** Hides what the person cannot do. The API is what actually stops them. */
export function useCan() {
  const staff = useStaff();
  return (permission: string) => Boolean(staff?.permissions.includes(permission));
}
