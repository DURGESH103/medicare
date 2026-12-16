import type { Product } from "@/types/catalog";
import type { ProductSnapshot } from "@/types/commerce";

export function toSnapshot(product: Product): ProductSnapshot {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    packSize: product.packSize,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    image: product.images[0].src,
    stock: product.stock,
    requiresPrescription: product.requiresPrescription,
  };
}

/** Saved data can be outdated or edited by hand, so check it before using it. */
export function isSnapshot(value: unknown): value is ProductSnapshot {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    ["id", "slug", "name", "brand", "packSize", "image"].every((key) => typeof item[key] === "string") &&
    ["price", "stock"].every((key) => Number.isFinite(item[key])) &&
    typeof item.requiresPrescription === "boolean"
  );
}
