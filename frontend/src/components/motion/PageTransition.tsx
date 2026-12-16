"use client";

import { m } from "framer-motion";
import { useEffect, type ReactNode } from "react";

/** The first page must paint immediately, so only later navigations fade in. */
let hasNavigated = false;

export function PageTransition({ children }: { children: ReactNode }) {
  useEffect(() => {
    hasNavigated = true;
  }, []);

  return (
    <m.div
      initial={hasNavigated ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      {children}
    </m.div>
  );
}
