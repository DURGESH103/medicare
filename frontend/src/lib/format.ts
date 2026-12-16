import { siteConfig } from "@/config/site";

const wholeFormatter = new Intl.NumberFormat(siteConfig.locale, {
  style: "currency",
  currency: siteConfig.currency,
  maximumFractionDigits: 0,
});

const fractionFormatter = new Intl.NumberFormat(siteConfig.locale, {
  style: "currency",
  currency: siteConfig.currency,
});

export function formatPrice(amount: number): string {
  return Number.isInteger(amount) ? wholeFormatter.format(amount) : fractionFormatter.format(amount);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(siteConfig.locale, { dateStyle: "medium" }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(siteConfig.locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

export function discountPercent(price: number, compareAtPrice?: number): number {
  if (!compareAtPrice || compareAtPrice <= price) return 0;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** tel: links must not contain spaces. */
export const phoneHref = `tel:${siteConfig.contact.phone.replace(/[^+\d]/g, "")}`;
export const emailHref = `mailto:${siteConfig.contact.email}`;
