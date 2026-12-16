"use client";

import { useEffect } from "react";
import { session } from "@/store/session";

/** Loads the customer's saved cart and wishlist when the site is opened. */
export function SessionSync() {
  useEffect(() => {
    void session.restore();
  }, []);
  return null;
}
