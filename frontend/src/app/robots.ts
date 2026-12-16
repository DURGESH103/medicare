import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  // A demo with sample medicines should not be indexed as a real pharmacy.
  if (siteConfig.demoMode) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/cart", "/checkout"] },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
