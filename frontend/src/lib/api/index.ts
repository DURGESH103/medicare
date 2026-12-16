/**
 * Public data, read on the server and cached for about a minute, so changes
 * made in the admin dashboard appear without a rebuild.
 */
import { cacheLife, cacheTag } from "next/cache";
import type { Category, Paginated, Product, ProductQuery, ProductReview, SortOption } from "@/types/catalog";
import type { Article } from "@/types/content";
import { ApiError, http } from "./http";
import { toArticle, toCategory, toProduct, type ApiProduct } from "./mappers";

const ordering: Record<SortOption, string> = {
  recommended: "recommended",
  "price-asc": "price",
  "price-desc": "-price",
  rating: "-rating",
  newest: "-created_at",
};

/** Uses the fallback when the API says there is nothing to show for this request. */
async function orElse<T>(fallback: T, statuses: number[], request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && statuses.includes(error.status)) return fallback;
    throw error;
  }
}

async function list(path: string): Promise<Paginated<Product>> {
  const page = await http.get<Paginated<ApiProduct>>(path);
  return { ...page, results: page.results.map(toProduct) };
}

export async function getProducts(query: ProductQuery): Promise<Paginated<Product>> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  query.categories?.forEach((slug) => params.append("category", slug));
  if (query.minPrice !== undefined) params.set("min_price", String(query.minPrice));
  if (query.maxPrice !== undefined) params.set("max_price", String(query.maxPrice));
  if (query.onOffer) params.set("on_offer", "true");
  if (query.inStock) params.set("in_stock", "true");
  if (query.requiresPrescription) params.set("requires_prescription", "true");
  params.set("ordering", ordering[query.sort ?? "recommended"]);
  params.set("page", String(query.page ?? 1));
  params.set("page_size", String(query.pageSize ?? 12));
  // A page past the end, or a filter typed into the address bar that makes no sense.
  const nothing = { count: 0, next: null, previous: null, results: [] };
  return orElse(nothing, [400, 404], list(`/products/?${params}`));
}

export async function getProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products", `product:${slug}`);
  const product = await orElse(null, [404], http.get<ApiProduct>(`/products/${encodeURIComponent(slug)}/`));
  return product && toProduct(product);
}

export async function getFeaturedProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  return (await list("/products/featured/")).results;
}

export async function getBestSellers(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  return (await list("/products/bestsellers/")).results;
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  const params = new URLSearchParams({ category: product.category, ordering: "-rating", page_size: String(limit + 1) });
  const { results } = await list(`/products/?${params}`);
  return results.filter((item) => item.id !== product.id).slice(0, limit);
}

export async function getReviews(productId: string): Promise<ProductReview[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  return (await http.get<Paginated<ProductReview>>(`/products/${productId}/reviews/?page_size=6`)).results;
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories");
  return (await http.get<Category[]>("/categories/")).map(toCategory);
}

export async function getArticles(): Promise<Article[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");
  return (await http.get<Article[]>("/articles/")).map(toArticle);
}

export async function getArticle(slug: string): Promise<Article | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");
  const article = await orElse(null, [404], http.get<Article>(`/articles/${encodeURIComponent(slug)}/`));
  return article && toArticle(article);
}
