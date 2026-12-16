"use client";

import { useRouter } from "next/navigation";
import { errorText } from "@/lib/api/http";
import { session } from "@/store/session";
import { toast } from "@/store/toast";

/** Signs the customer out and returns to the home page. */
export function useSignOut() {
  const router = useRouter();
  return async () => {
    try {
      await session.signOut();
      router.push("/");
    } catch (error) {
      toast.show(errorText(error));
    }
  };
}
