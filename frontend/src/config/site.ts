/**
 * SITE CONFIGURATION: branding, formats and wording for this pharmacy.
 *
 * Name, logo, contact details, hours, social links and delivery prices come from
 * Pharmacy settings in the admin dashboard; the values here are used if the API
 * cannot be reached. Components read from here and never hardcode
 * business details. See docs/CUSTOMIZATION.md for a walkthrough.
 */
import type { SiteConfig } from "@/types/site";
import { withPharmacySettings } from "./pharmacy-settings";

export const siteConfig: SiteConfig = withPharmacySettings({
  /**
   * Says that the shop is not open yet, keeps ratings out of structured data and asks search
   * engines to stay away. Set to false once products, policies and licences are confirmed.
   */
  demoMode: true,

  name: "MediCare Pharmacy",
  /** Under the icon of the installed app, where only about 12 letters fit. */
  shortName: "MediCare",
  legalName: "MediCare Healthcare",
  tagline: "Your everyday pharmacy, online",
  description:
    "Vitamins, personal care, first aid, hygiene products and health devices from a team you can talk to. Delivered to your door.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  /**
   * Leave `src` empty to use the built-in capsule mark, which follows the brand
   * colours. To use your own logo, drop a file in /public and set its path.
   */
  logo: { src: "", width: 140, height: 36 },

  /** Every tint and shade in the interface is derived from these two colours. */
  theme: {
    primary: "#0b7a75",
    ink: "#10263f",
  },

  locale: "en-IN",
  language: "en",
  currency: "INR",

  contact: {
    phone: "+91 91998 32950",
    email: "dkumar11dec2003@gmail.com",
    address: {
      line1: "12, Main Road",
      line2: "Anna Nagar",
      city: "Chennai",
      region: "Tamil Nadu",
      postalCode: "600040",
      country: "India",
      countryCode: "IN",
    },
  },

  hours: [
    { days: "Monday to Saturday", time: "9:00 am – 9:00 pm" },
    { days: "Sunday", time: "10:00 am – 6:00 pm" },
  ],

  /** Remove an entry to hide it everywhere. */
  social: [
    { platform: "instagram", url: "https://instagram.com/" },
    { platform: "facebook", url: "https://facebook.com/" },
  ],

  delivery: {
    fee: 49,
    freeAbove: 499,
    estimate: "2–4 working days",
    dispatchCutoff: "4:00 pm",
    areas: "across India",
    returnWindowDays: 7,
  },

  /** Payment methods offered at checkout and listed in the footer. Each needs a match in backend/orders/payments.py. */
  payments: [
    {
      id: "cod",
      label: "Pay on delivery",
      description: "Pay by cash or UPI when your order arrives.",
    },
  ],

  /** Local formats used to validate forms. */
  validation: {
    phone: {
      pattern: "^(\\+91[\\s-]?)?[6-9]\\d{4}[\\s-]?\\d{5}$",
      message: "Enter a 10-digit mobile number",
      example: "98765 43210",
    },
    postalCode: {
      label: "PIN code",
      pattern: "^[1-9]\\d{5}$",
      message: "Enter a 6-digit PIN code",
      example: "600040",
    },
  },

  prescription: {
    reviewTime: "within 4 working hours",
    maxFileSizeMb: 5,
  },

  /**
   * This pharmacy has no licence number yet. Selling medicines needs one. Once there is one, add it
   * here and it appears in the footer, on the About page and in the terms:
   * registration: { label: "Pharmacy licence", number: "..." },
   */
});
