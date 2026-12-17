import type { Metadata, Viewport } from "next";
import { Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import type { CSSProperties } from "react";
import { siteConfig } from "@/config/site";
import "./globals.css";

const heading = Red_Hat_Display({ variable: "--font-heading", subsets: ["latin", "latin-ext"] });
const text = Red_Hat_Text({ variable: "--font-text", subsets: ["latin", "latin-ext"] });

const { name, shortName, tagline, description, url, theme, language, locale } = siteConfig;

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: `${name}: ${tagline}`, template: `%s | ${name}` },
  description,
  applicationName: name,
  appleWebApp: { title: shortName, statusBarStyle: "default" },
  openGraph: { type: "website", siteName: name, locale: locale.replace("-", "_"), description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: theme.ink, viewportFit: "cover" };

/** Shared by the shop and the admin dashboard, which each add their own layout. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={language}
      className={`${heading.variable} ${text.variable}`}
      style={{ "--brand": theme.primary, "--ink": theme.ink } as CSSProperties}
    >
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
