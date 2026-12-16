export interface ProductImage {
  src: string;
  alt: string;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  brand: string;
  /** Category slug. */
  category: string;
  /** Pack size or strength shown next to the name, e.g. "60 capsules". */
  packSize: string;
  price: number;
  /** Price before discount. Omit when the product is not on offer. */
  compareAtPrice?: number;
  rating: number;
  reviewCount: number;
  images: ProductImage[];
  summary: string;
  description: string;
  highlights: string[];
  details: { label: string; value: string }[];
  directions: string;
  safety: string;
  /** Can only be ordered with a prescription a pharmacist has approved. */
  requiresPrescription: boolean;
  stock: number;
}

export interface ProductReview {
  id: number;
  /** First name only. */
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  image: string;
  imageAlt: string;
  productCount: number;
}

export type SortOption = "recommended" | "price-asc" | "price-desc" | "rating" | "newest";

export interface ProductQuery {
  q?: string;
  categories?: string[];
  minPrice?: number;
  maxPrice?: number;
  onOffer?: boolean;
  inStock?: boolean;
  requiresPrescription?: boolean;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
}

/** Same shape as Django REST Framework's PageNumberPagination. */
export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
