import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getArticles, getProducts } from "@/lib/api";

const pages = ["", "/shop", "/categories", "/about", "/contact", "/faq", "/prescription", "/wellness", "/privacy", "/terms", "/shipping-returns"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, articles] = await Promise.all([getProducts({ pageSize: 1000 }), getArticles()]);
  return [
    ...pages,
    ...products.results.map(({ slug }) => `/product/${slug}`),
    ...articles.map(({ slug }) => `/wellness/${slug}`),
  ].map((path) => ({ url: `${siteConfig.url}${path}` }));
}
