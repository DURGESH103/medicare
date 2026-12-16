"use client";

import { useEffect, useState } from "react";
import { errorText } from "@/lib/api/http";
import { account, useUser } from "@/store/account";

/** Loads the customer's orders and prescriptions, and says why if it cannot. */
export function useAccountData() {
  const email = useUser()?.email;
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    if (!email) return;
    Promise.all([account.loadOrders(), account.loadPrescriptions()]).then(
      () => setLoadError(""),
      (error) => setLoadError(errorText(error)),
    );
  }, [email]);
  return loadError;
}
