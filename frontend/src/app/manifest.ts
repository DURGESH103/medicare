import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

/** Lets people install the shop as an app. Follows the pharmacy's name and colours. */
export default function manifest(): MetadataRoute.Manifest {
  const { name, legalName, description, language, theme } = siteConfig;
  return {
    id: "/",
    name: legalName,
    short_name: name,
    description,
    lang: language,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: theme.ink,
    categories: ["health", "medical", "shopping"],
    icons: [
      { src: "/app-icon/192.png", sizes: "192x192", type: "image/png" },
      { src: "/app-icon/512.png", sizes: "512x512", type: "image/png" },
      // Android cuts this one into its own shape.
      { src: "/app-icon/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Shop", url: "/shop" },
      { name: "Your orders", url: "/account/orders" },
      { name: "Upload a prescription", url: "/prescription" },
    ],
  };
}
