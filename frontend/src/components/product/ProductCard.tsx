import { FileText } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Price } from "@/components/ui/Price";
import { Rating } from "@/components/ui/Rating";
import { discountPercent } from "@/lib/format";
import { toSnapshot } from "@/store/snapshot";
import type { Product } from "@/types/catalog";
import { AddToCartButton } from "./AddToCartButton";
import { ProductCardMotion } from "./ProductCardMotion";
import { WishlistButton } from "./WishlistButton";

interface ProductCardProps {
  product: Product;
  /** Use for images visible on first paint. */
  eager?: boolean;
  headingLevel?: "h2" | "h3";
}

export function ProductCard({ product, eager, headingLevel: Heading = "h3" }: ProductCardProps) {
  const snapshot = toSnapshot(product);
  const discount = discountPercent(product.price, product.compareAtPrice);

  return (
    <ProductCardMotion>
      <div className="relative overflow-hidden rounded-card bg-surface">
        <Image
          src={product.images[0].src}
          alt=""
          width={600}
          height={600}
          sizes="(min-width: 1280px) 300px, (min-width: 768px) 31vw, 46vw"
          loading={eager ? "eager" : "lazy"}
          className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        {product.requiresPrescription ? (
          <span className="absolute top-3 left-3 rounded-full bg-ink-900 px-2.5 py-1 text-xs font-semibold text-white">
            Prescription
          </span>
        ) : (
          discount > 0 && (
            <span className="absolute top-3 left-3 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">
              {discount}% off
            </span>
          )
        )}
      </div>

      <div className="flex flex-1 flex-col px-1 pt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm text-ink-600">{product.brand}</p>
          <Rating value={product.rating} count={product.reviewCount} />
        </div>
        <Heading className="mt-1 font-sans text-[0.9375rem] leading-snug font-semibold tracking-normal text-pretty md:text-base">
          {/* The link covers the card; buttons sit above it. */}
          <Link href={`/product/${product.slug}`} className="after:absolute after:inset-0 after:rounded-card">
            {product.name}
          </Link>
        </Heading>
        <p className="mb-2 text-sm text-ink-600">{product.packSize}</p>
        <div className="mt-auto">
          <Price price={product.price} compareAtPrice={product.compareAtPrice} />
        </div>
      </div>

      <div className="relative z-10 mt-3">
        {product.requiresPrescription ? (
          <ButtonLink href={`/prescription?product=${product.slug}`} size="sm" variant="secondary" className="w-full !px-2">
            <FileText aria-hidden className="size-4 max-xs:hidden" />
            Upload prescription
          </ButtonLink>
        ) : (
          <AddToCartButton product={snapshot} className="w-full !px-2" />
        )}
      </div>
      <WishlistButton product={snapshot} className="absolute top-2 right-2 z-10" />
    </ProductCardMotion>
  );
}
