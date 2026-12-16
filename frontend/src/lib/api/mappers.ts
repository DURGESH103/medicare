/** Turns API responses into the shapes the components use. */
import type { Category, Product } from "@/types/catalog";
import type { CartItem, Order, ProductSnapshot } from "@/types/commerce";
import type { Article } from "@/types/content";
import { mediaUrl } from "./http";

export interface ApiProductSummary {
  id: number;
  name: string;
  slug: string;
  brand: string;
  packSize: string;
  price: number;
  discountPrice: number | null;
  productImage: string;
  stockQuantity: number;
  requiresPrescription: boolean;
}

export interface ApiProduct extends ApiProductSummary {
  sku: string;
  category: { id: number; name: string; slug: string };
  additionalImages: { id: number; image: string; alt: string }[];
  summary: string;
  description: string;
  highlights: string[];
  details: { label: string; value: string }[];
  directions: string;
  safety: string;
  ratingAverage: number;
  reviewCount: number;
}

export interface ApiCart {
  items: { id: number; product: ApiProductSummary; quantity: number; maxQuantity: number }[];
  delivery: { fee: number; freeAbove: number };
}

/** The API sends the normal price and the offer price; components show the price to pay and the old one. */
const prices = ({ price, discountPrice }: ApiProductSummary) =>
  discountPrice === null ? { price } : { price: discountPrice, compareAtPrice: price };

export const toSnapshot = (product: ApiProductSummary): ProductSnapshot => ({
  id: String(product.id),
  slug: product.slug,
  name: product.name,
  brand: product.brand,
  packSize: product.packSize,
  ...prices(product),
  image: mediaUrl(product.productImage),
  stock: product.stockQuantity,
  requiresPrescription: product.requiresPrescription,
});

export const toProduct = (product: ApiProduct): Product => ({
  id: String(product.id),
  sku: product.sku,
  slug: product.slug,
  name: product.name,
  brand: product.brand,
  category: product.category.slug,
  packSize: product.packSize,
  ...prices(product),
  rating: product.ratingAverage,
  reviewCount: product.reviewCount,
  images: [
    { src: mediaUrl(product.productImage), alt: `${product.brand} ${product.name}, ${product.packSize}` },
    ...product.additionalImages.map(({ image, alt }) => ({ src: mediaUrl(image), alt })),
  ],
  summary: product.summary,
  description: product.description,
  highlights: product.highlights,
  details: product.details,
  directions: product.directions,
  safety: product.safety,
  requiresPrescription: product.requiresPrescription,
  stock: product.stockQuantity,
});

export const toCartItems = (cart: ApiCart): CartItem[] =>
  cart.items.map(({ id, product, quantity, maxQuantity }) => ({
    ...toSnapshot(product),
    stock: maxQuantity,
    quantity,
    lineId: id,
  }));

export const toCategory = (category: Category): Category => ({ ...category, image: mediaUrl(category.image) });
export const toArticle = (article: Article): Article => ({ ...article, image: mediaUrl(article.image) });
export const toOrder = (order: Order): Order => ({
  ...order,
  items: order.items.map((item) => ({ ...item, productImage: mediaUrl(item.productImage) })),
});
