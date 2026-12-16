"use client";

import { m } from "framer-motion";
import type { ReactNode } from "react";

/** Client wrapper for the hover lift, so the card itself stays server-rendered. */
export function ProductCardMotion({ children }: { children: ReactNode }) {
  return (
    <m.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="group relative flex h-full flex-col"
    >
      {children}
    </m.article>
  );
}
