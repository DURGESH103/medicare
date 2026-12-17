export type SocialPlatform = "instagram" | "facebook" | "x" | "youtube" | "linkedin";
export type PaymentMethodId = "cod" | "online";

export interface SiteConfig {
  demoMode: boolean;
  name: string;
  shortName: string;
  legalName: string;
  tagline: string;
  description: string;
  url: string;
  logo: { src: string; width: number; height: number };
  theme: { primary: string; ink: string };
  locale: string;
  language: string;
  currency: string;
  contact: {
    phone: string;
    email: string;
    address: {
      line1: string;
      line2?: string;
      city: string;
      region: string;
      postalCode: string;
      country: string;
      countryCode: string;
    };
  };
  hours: { days: string; time: string }[];
  social: { platform: SocialPlatform; url: string }[];
  delivery: {
    fee: number;
    freeAbove: number;
    estimate: string;
    dispatchCutoff: string;
    areas: string;
    returnWindowDays: number;
  };
  payments: { id: PaymentMethodId; label: string; description: string }[];
  validation: {
    phone: { pattern: string; message: string; example: string };
    postalCode: { label: string; pattern: string; message: string; example: string };
  };
  prescription: { reviewTime: string; maxFileSizeMb: number };
  registration?: { label: string; number: string };
}
