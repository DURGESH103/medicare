"use client";

import { useEffect, useEffectEvent } from "react";

/**
 * Next.js keeps recently visited pages mounted but hidden. Use this to clear
 * one-off states, such as an order confirmation, so they are gone on return.
 */
export function useResetOnLeave(reset: () => void) {
  const onLeave = useEffectEvent(reset);
  useEffect(() => () => onLeave(), []);
}
