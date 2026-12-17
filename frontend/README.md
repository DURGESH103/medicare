# MediCare: storefront and admin dashboard

A responsive pharmacy storefront that any pharmacy can rebrand. Products, accounts, carts, orders and
prescriptions come from the Django API in `../backend`.

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Lucide.

## Run it

The staff dashboard is part of the same app, at `/admin`. The shop never links to it.

Start the [backend](../backend/README.md) first, then:

```bash
npm install
npm run dev        # http://localhost:3000 and http://localhost:3000/admin/login
```

| Command | What it does |
|---|---|
| `npm run build` then `npm start` | Production build and server |
| `npm run lint` / `npm run typecheck` | Code checks |

`npm run build` also needs the API running. Copy `.env.example` to `.env.local` to change the API address.

## Structure

```
src/
  app/          Routes only: metadata, data loading, loading and error states
    (store)/    The shop, with its header and footer
    admin/      The dashboard, with its own layout and theme
  components/   layout, home, product, shop, cart, forms, account, ui, motion
    admin/      Dashboard parts; screens/ has one file per module
  config/       site.ts (all business details) and navigation.ts
  data/         FAQs and customer testimonials (none yet)
  hooks/        Form handling
  lib/          Formatting, validation, shop URL parsing
  lib/api/      All communication with the Django API
  store/        Cart, wishlist, account and admin session state
  types/        Shared TypeScript types
docs/           Customisation, how the API is used, image credits
```

- [Set it up for a pharmacy](docs/CUSTOMIZATION.md)
- [How the site uses the API](docs/API_INTEGRATION.md)
- [Image credits](docs/IMAGE_CREDITS.md)

## How it works

- **Shop filters live in the URL**, so results can be shared, bookmarked and used with the back button.
- **Guests keep their cart and wishlist in the browser.** Signing in moves both into the account, so they
  follow the customer to other devices. Checkout and prescriptions require an account.
- **Prescription medicines** show an upload form instead of "Add to cart" until a pharmacist approves the
  request. Django enforces this; the page only reflects it.
- **Prices on screen are for display.** Django calculates what is charged, and checkout stops with a message
  if a price changed.

- **The admin dashboard** asks the API who is signed in before it shows anything, and lists only the modules that
  person may open. That is for convenience: the API checks every request itself.
- **Dashboard lists** keep their search, filters and page in the URL. Light or dark follows the device until
  someone uses the button in the top bar.

## Before launch

1. Confirm the products, prices, contact details and policy text, and replace the illustrations with real photos.
   Add the licence number as `registration` in `src/config/site.ts`. Medicines cannot be sold without one.
2. Have health content reviewed by a qualified professional and policies by a lawyer.
3. Set `demoMode: false` in `src/config/site.ts`. This removes the sample-data notices, adds ratings to
   structured data and lets search engines index the site (the demo blocks them).
4. Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_API_URL`, then deploy to any Node.js host that supports Next.js.
   See the backend's [production notes](../backend/README.md#production).
