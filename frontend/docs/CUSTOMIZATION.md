# Set it up for a pharmacy

## In the admin dashboard

Open **Pharmacy settings** at http://localhost:3000/admin to change the name, logo, phone, email, address,
opening hours, delivery charges and text, and social links. Delivery charges apply in the cart at once. Restart or
rebuild the frontend to show the other changes.

Products, categories and articles are also edited there. Tick **Prescription needed** on every
prescription-only medicine.

## In `src/config/site.ts`

| To change | Edit |
|---|---|
| Legal name, tagline, description | `legalName`, `tagline`, `description` |
| Colours | `theme.primary` and `theme.ink`. Every tint, icon, share image and the dashboard follow |
| Return window | `delivery` |
| Currency and number format | `currency`, `locale` |
| Phone and postal code formats | `validation` |
| Payment methods shown (the backend must support each one) | `payments` |
| Prescription review time and file size | `prescription` |
| Licence number | `registration` |

**Choosing colours:** white text sits on `theme.primary`, so pick one with a contrast ratio of at
least 4.5:1 against white. `theme.ink` should be very dark.

## Other content

| Content | File |
|---|---|
| FAQs, testimonials | `src/data/faqs.ts`, `testimonials.ts` |
| Policy pages | `src/app/(store)/privacy`, `terms`, `shipping-returns` |

## Fonts

Fonts load in `src/app/layout.tsx`. Next.js needs font names written in code, so they cannot come
from the config file.

## Installable app

Visitors can install the shop on a phone or computer. The name, colours and icon come from `site.ts`; see
`src/app/manifest.ts` and `src/app/app-icon/`. The icon is the built-in mark, so change `src/lib/brand-mark.tsx`
to use your own. `src/app/sw.js/` holds the page shown without internet. It runs only in a production build.
