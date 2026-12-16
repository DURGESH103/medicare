import type { NextConfig } from "next";

const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api");
const apiIsLocal = ["localhost", "127.0.0.1"].includes(apiUrl.hostname);

/**
 * Pharmacy details edited in the admin dashboard. They are read once, when the
 * site is built or `next dev` starts, and override the values in config/site.ts.
 */
async function pharmacySettings(): Promise<string> {
  try {
    const response = await fetch(`${apiUrl.href.replace(/\/$/, "")}/pharmacy/settings/`, { signal: AbortSignal.timeout(5000) });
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
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [new URL("/media/**", apiUrl.origin)],
    // Needed to load images from a Django server on this computer. Off in production.
    dangerouslyAllowLocalIP: apiIsLocal,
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
  return { ...nextConfig, env: { PHARMACY_SETTINGS: await pharmacySettings() } };
}
