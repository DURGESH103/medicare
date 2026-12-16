"use client";

import { Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { QuantitySelector } from "@/components/ui/QuantitySelector";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { cart, maxQuantityFor } from "@/store/cart";
import type { CartItem } from "@/types/commerce";

interface CartLineProps {
  item: CartItem;
  onNavigate?: () => void;
  size?: "sm" | "lg";
}

export function CartLine({ item, onNavigate, size = "sm" }: CartLineProps) {
  return (
    <div className="flex gap-4 py-4">
      <Link
        href={`/product/${item.slug}`}
        onClick={onNavigate}
        tabIndex={-1}
        aria-hidden
        className={cn("shrink-0 self-start overflow-hidden rounded-field bg-surface", size === "lg" ? "size-24 md:size-28" : "size-20")}
      >
        <Image src={item.image} alt="" width={112} height={112} className="size-full object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link href={`/product/${item.slug}`} onClick={onNavigate} className="leading-snug font-semibold hover:text-brand-700">
              {item.name}
            </Link>
            <p className="text-sm text-ink-600">
              {item.brand}, {item.packSize}
            </p>
          </div>
          <p className="font-display font-bold tabular-nums">{formatPrice(item.price * item.quantity)}</p>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <QuantitySelector
            value={item.quantity}
            max={maxQuantityFor(item)}
            onChange={(quantity) => cart.setQuantity(item.id, quantity)}
            label={item.name}
          />
          <button
            type="button"
            onClick={() => cart.remove(item.id)}
            aria-label={`Remove ${item.name}`}
            className="-mr-2.5 grid size-11 place-items-center rounded-full text-ink-600 hover:bg-brand-100 hover:text-danger"
          >
            <Trash2 aria-hidden className="size-[1.125rem]" />
          </button>
        </div>
      </div>
    </div>
  );
}
