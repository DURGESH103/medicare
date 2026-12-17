import type { NextConfig } from "next";

const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api");
const apiIsLocal = ["localhost", "127.0.0.1"].includes(apiUrl.hostname);
/** A free hosted API sleeps when nobody uses it, and needs about a minute to wake up. */
const apiTimeout = apiIsLocal ? 5_000 : 120_000;
/** Vercel knows the public address of the site, so it need not be set there. */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

/**
 * Pharmacy details edited in the admin dashboard. They are read once, when the
 * site is built or `next dev` starts, and override the values in config/site.ts.
 */
async function pharmacySettings(): Promise<string> {
  try {
    const response = await fetch(`${apiUrl.href.replace(/\/$/, "")}/pharmacy/settings/`, { signal: AbortSignal.timeout(apiTimeout) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return JSON.stringify(await response.json());
  } catch (error) {
    console.warn(`Using the pharmacy details in src/config/site.ts, because ${apiUrl.href} did not answer.`, error);
    return "";
  }
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Build a few pages at a time. Otherwise hundreds of requests reach the API at once, and a small server refuses some.
  experimental: { cpus: 2, staticGenerationMaxConcurrency: 4 },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [new URL("/media/**", apiUrl.origin)],
    // Needed to load images from a Django server on this computer. Off in production.
    dangerouslyAllowLocalIP: apiIsLocal,
  },
  // Django's addresses end with a slash, so Next.js must not remove it there. Pages still lose theirs.
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [{ source: "/:path((?!api/).+)/", destination: "/:path", permanent: true }];
  },
  /**
   * The browser calls a hosted API through this site's own address. Browsers do not
   * send sign-in cookies between unrelated domains such as vercel.app and onrender.com.
   */
  async rewrites() {
    return apiIsLocal ? [] : [{ source: "/api/:path*/", destination: `${apiUrl.origin}/api/:path*/` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default async function config(): Promise<NextConfig> {
  return { ...nextConfig, env: { PHARMACY_SETTINGS: await pharmacySettings(), NEXT_PUBLIC_SITE_URL: siteUrl } };
}
