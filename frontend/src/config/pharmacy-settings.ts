import type { SiteConfig } from "@/types/site";

/** The answer of GET /api/pharmacy/settings/. */
interface PharmacySettings {
  pharmacy_name: string;
  logo: string | null;
  phone: string;
  email: string;
  address: { line1: string; line2: string; city: string; region: string; postal_code: string; country: string };
  opening_hours: { days: string; time: string }[];
  delivery: { information: string; fee: number; free_above: number };
  social_links: { platform: string; url: string }[];
}

/** Replaces sample details with the ones saved in the admin dashboard. See next.config.ts. */
export function withPharmacySettings(config: SiteConfig): SiteConfig {
  if (!process.env.PHARMACY_SETTINGS) return config;
  const saved = JSON.parse(process.env.PHARMACY_SETTINGS) as PharmacySettings;
  const { address, delivery } = saved;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";
  return {
    ...config,
    name: saved.pharmacy_name,
    logo: saved.logo ? { ...config.logo, src: new URL(saved.logo, apiUrl).href } : config.logo,
    contact: {
      phone: saved.phone,
      email: saved.email,
      address: {
        line1: address.line1,
        line2: address.line2 || undefined,
        city: address.city,
        region: address.region,
        postalCode: address.postal_code,
        country: address.country,
        countryCode: config.contact.address.countryCode,
      },
    },
    hours: saved.opening_hours,
    social: saved.social_links as SiteConfig["social"],
    delivery: { ...config.delivery, fee: delivery.fee, freeAbove: delivery.free_above, estimate: delivery.information },
  };
}
