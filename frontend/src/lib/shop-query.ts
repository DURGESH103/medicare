import type { ProductQuery, SortOption } from "@/types/catalog";

export const PAGE_SIZE = 12;

export const sortOptions: { value: SortOption; label: string }[] = [
  { value: "recommended", label: "Popular" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Highest rated" },
  { value: "newest", label: "Newest" },
];

export type RawSearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function price(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : undefined;
}

/** Filters live in the URL, so results can be shared, bookmarked and crawled. */
export function parseShopQuery(params: RawSearchParams): ProductQuery {
  const sort = first(params.sort);
  const page = Number(first(params.page));
  return {
    q: first(params.q)?.trim().slice(0, 80) || undefined,
    categories: first(params.category)?.split(",").filter(Boolean).slice(0, 20) ?? [],
    minPrice: price(first(params.min)),
    maxPrice: price(first(params.max)),
    onOffer: first(params.offer) === "1",
    inStock: first(params.stock) === "1",
    sort: sortOptions.some((option) => option.value === sort) ? (sort as SortOption) : "recommended",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function shopHref(query: ProductQuery): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.categories?.length) params.set("category", query.categories.join(","));
  if (query.minPrice !== undefined) params.set("min", String(query.minPrice));
  if (query.maxPrice !== undefined) params.set("max", String(query.maxPrice));
  if (query.onOffer) params.set("offer", "1");
  if (query.inStock) params.set("stock", "1");
  if (query.sort && query.sort !== "recommended") params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.toString().replace(/%2C/g, ",");
  return search ? `/shop?${search}` : "/shop";
}

export function countActiveFilters(query: ProductQuery): number {
  return (
    (query.categories?.length ?? 0) +
    Number(query.minPrice !== undefined || query.maxPrice !== undefined) +
    Number(Boolean(query.onOffer)) +
    Number(Boolean(query.inStock))
  );
}
