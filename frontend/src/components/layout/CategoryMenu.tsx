"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/catalog";

export function CategoryMenu({ categories, active }: { categories: Category[]; active: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <li
      ref={ref}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !ref.current?.contains(event.relatedTarget)) close();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex min-h-11 items-center gap-1 rounded-full px-3.5 font-medium transition-colors hover:text-brand-700",
          active && "text-brand-700",
        )}
      >
        Categories
        <ChevronDown aria-hidden className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            id={panelId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="absolute top-full left-0 z-10 mt-2 w-[34rem] rounded-panel bg-white p-3 shadow-float ring-1 ring-line"
          >
            <ul className="grid max-h-[calc(100dvh-14rem)] grid-cols-2 gap-1 overflow-y-auto">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/shop?category=${category.slug}`}
                    onClick={close}
                    className="flex items-center gap-3 rounded-card p-2 hover:bg-brand-50"
                  >
                    <Image src={category.image} alt="" width={56} height={56} className="size-14 rounded-field object-cover" />
                    <span>
                      <span className="block font-semibold">{category.name}</span>
                      <span className="text-sm text-ink-600">{category.productCount} products</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/categories"
              onClick={close}
              className="mt-2 block rounded-full bg-brand-100 py-3 text-center font-semibold text-brand-700 hover:bg-brand-200"
            >
              See all categories
            </Link>
          </m.div>
        )}
      </AnimatePresence>
    </li>
  );
}
