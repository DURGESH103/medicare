"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuantitySelectorProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  /** Product name, so screen readers know which quantity is changing. */
  label: string;
  size?: "md" | "lg";
}

export function QuantitySelector({ value, max, onChange, label, size = "md" }: QuantitySelectorProps) {
  const button = cn(
    "grid place-items-center rounded-full text-ink-900 transition-colors hover:bg-brand-100 disabled:text-ink-300 disabled:hover:bg-transparent",
    size === "lg" ? "size-12" : "size-11",
  );
  return (
    <div role="group" aria-label={`Quantity of ${label}`} className="inline-flex items-center rounded-full ring-1 ring-inset ring-line-strong">
      <button type="button" className={button} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label="Decrease quantity">
        <Minus aria-hidden className="size-4" />
      </button>
      <span aria-live="polite" className="min-w-7 text-center font-semibold tabular-nums">
        {value}
      </span>
      <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Increase quantity">
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}
