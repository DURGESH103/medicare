"use client";

import { Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Price } from "@/components/ui/Price";
import { useHydrated } from "@/store/create-store";
import { useWishlist } from "@/store/wishlist";
import { AddToCartButton } from "./AddToCartButton";
import { productGridClass } from "./ProductGrid";
import { WishlistButton } from "./WishlistButton";

export function WishlistView() {
  const hydrated = useHydrated();
  const items = useWishlist();

  if (!hydrated) return <div role="status" aria-label="Loading your wishlist" className="skeleton h-80 !rounded-panel" />;

  if (items.length === 0) {
    return (
      <EmptyState icon={Heart} title="Nothing saved yet" description="Tap the heart on any product to keep it here for later.">
        <ButtonLink href="/shop">Find something to save</ButtonLink>
      </EmptyState>
    );
  }

  return (
    <ul className={productGridClass}>
      {items.map((item) => (
        <li key={item.id} className="group relative flex flex-col">
          <Image src={item.image} alt="" width={600} height={600} sizes="(min-width: 1280px) 300px, 46vw" className="aspect-square w-full rounded-card bg-surface object-cover" />
          <div className="flex-1 px-1 pt-3 pb-3">
            <p className="text-sm text-ink-600">{item.brand}</p>
            <h2 className="mt-1 font-sans leading-snug font-semibold tracking-normal">
              <Link href={`/product/${item.slug}`} className="after:absolute after:inset-0 after:rounded-card">
                {item.name}
              </Link>
            </h2>
            <p className="mb-2 text-sm text-ink-600">{item.packSize}</p>
            <Price price={item.price} compareAtPrice={item.compareAtPrice} />
          </div>
          <div className="relative z-10">
            {item.requiresPrescription ? (
              <ButtonLink href={`/prescription?product=${item.slug}`} size="sm" variant="secondary" className="w-full !px-2">
                Upload prescription
              </ButtonLink>
            ) : (
              <AddToCartButton product={item} className="w-full !px-2" />
            )}
          </div>
          <WishlistButton product={item} className="absolute top-2 right-2 z-10" />
        </li>
      ))}
    </ul>
  );
}
