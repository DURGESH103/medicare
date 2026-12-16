# How the site uses the API

Set `NEXT_PUBLIC_API_URL` in `.env.local`. Pages and components never call the API directly; they use
`src/lib/api`. The endpoints are documented at `/api/docs/` on the running backend.

| File | Role |
|---|---|
| `index.ts` | Products, categories and articles for pages. Cached for a few minutes |
| `actions.ts` | Customer actions: sign in, profile, addresses, orders, prescriptions, reviews, contact |
| `admin.ts` | The dashboard's client. Screens load data with `hooks/useAdminData.ts` |
| `http.ts` | Sends requests with cookies, renews an expired session once, turns errors into messages, converts snake_case to camelCase and back |
| `mappers.ts` | Turns API answers into the types in `src/types` |

Cart and wishlist requests are in `src/store/cart.ts` and `wishlist.ts`. Changes show at once and are sent
in order; if the server refuses one, the customer sees why and the saved cart is loaded again.

## Sign-in

Django sets the tokens as `HttpOnly` cookies, so there is no token in JavaScript or browser storage. Cookies
are only sent when the site and the API share a domain. In development, `http.ts` matches `localhost` and
`127.0.0.1` for you. Add every address the site is served from to `FRONTEND_ORIGINS` in `backend/.env`.

The dashboard signs in separately, with its own cookies, so one browser can hold a customer session and a staff
session at the same time.

## Add a dashboard page

1. Add the endpoint to `backend/adminapi`, with the permission it needs in `needs`.
2. Add a screen in `src/components/admin/screens/`. `ResourceList` gives you search, filters, table and pages.
3. Add a page in `src/app/admin/(panel)/` and an entry in `AdminShell.tsx`.

## Pharmacy details

`next.config.ts` reads the pharmacy settings from the API when the site is built or `npm run dev` starts.
They replace the matching values in `src/config/site.ts`, which are used only if the API does not answer.

## Not built yet

- Online payment. The backend README explains where to add it.
- Email or SMS when an order or prescription changes. Customers see the change in their account.
