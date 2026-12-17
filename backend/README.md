# MediCare API

Django REST API for the MediCare storefront and its admin dashboard. It shares no code with `frontend/`.

**Stack:** Python 3.13, Django 5.2 LTS, Django REST Framework, Simple JWT, MySQL 8

## Set up

Run these from `backend/`. They work in both Command Prompt and PowerShell, with one exception noted in step 2.
`.venv\Scripts\python` runs the project's own Python, so there is nothing to activate.

1. **Install packages**

   ```bat
   py -3.13 -m venv .venv
   .venv\Scripts\python -m pip install -r requirements.txt
   ```

2. **Create the database.** Copy `setup_mysql.sql` to `setup_mysql.local.sql`, which Git ignores. Replace
   `CHANGE_ME` in the copy with a password of your own, then run it as a MySQL administrator:

   ```bat
   "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -u root -p -h 127.0.0.1 -P 3307 -e "source setup_mysql.local.sql"
   ```

   In PowerShell, put `& ` in front of the line. Change the path and port to match your MySQL server.

3. **Configure.** Copy `.env.example` to `.env` if you have no `.env` yet. Set `SECRET_KEY`, `DB_PORT` and
   `DB_PASSWORD` (the password from step 2).

4. **Create the tables, sample data and an administrator**

   ```bat
   .venv\Scripts\python manage.py migrate
   .venv\Scripts\python manage.py seed_demo
   .venv\Scripts\python manage.py load_shop
   .venv\Scripts\python manage.py createsuperuser
   ```

5. **Run it:** `.venv\Scripts\python manage.py runserver`

After updating the code, run `migrate` again before starting the server.

`seed_demo` adds sample categories, products, articles and reviews. Running it again adds nothing twice.

`load_shop` then puts this pharmacy's own details and products in their place, from `core/shop/shop.json`,
`core/shop/products.csv` and `core/shop/images/`. Then it adds the later lists, such as `more.csv`, once each. Medicines are
added without stock, so nobody can order them before the pharmacy has a licence. The samples are hidden, not deleted. It works only while the
pharmacy settings still hold the sample phone number; after that, make changes in the admin dashboard.

## Apps

| App | Contents |
|---|---|
| `accounts` | Users (sign in by email), JWT cookies, profile, delivery addresses, password reset |
| `categories`, `products` | Catalogue, images, stock, search and filters |
| `cart` | Cart and wishlist |
| `orders` | Checkout, orders, status history, payments, refunds |
| `reviews` | Product reviews and ratings |
| `pharmacy` | Pharmacy settings, prescriptions, articles, contact messages, newsletter |
| `adminapi` | The API behind the admin dashboard |
| `core` | Staff roles, validation, file storage, error format, `seed_demo`, `load_shop` |

## Endpoints

All are under `/api`. Try them at `/api/docs/`; `/api/redoc/` and `/api/schema/` describe the same API.

| Endpoint | Methods | Sign-in |
|---|---|---|
| `/accounts/register/`, `login/`, `logout/`, `token/refresh/` | POST | No |
| `/accounts/password-reset/`, `password-reset/confirm/` | POST | No |
| `/accounts/profile/` | GET, PATCH | Yes |
| `/accounts/addresses/`, `{id}/` | GET and POST, GET, PATCH and DELETE | Yes |
| `/products/`, `featured/`, `bestsellers/`, `search/?q=`, `{id or slug}/` | GET | No |
| `/products/{id}/reviews/` | GET, POST | To post |
| `/categories/` | GET | No |
| `/cart/`, `add/`, `items/{id}/`, `clear/` | GET, POST, PATCH and DELETE, DELETE | Yes |
| `/wishlist/`, `/wishlist/{product id}/` | GET and POST, DELETE | Yes |
| `/orders/`, `{id}/` | GET | Yes |
| `/orders/checkout/`, `{id}/cancel/` | POST | Yes |
| `/prescriptions/`, `{id}/` | GET, POST to upload | Yes |
| `/pharmacy/settings/`, `/articles/`, `/articles/{slug}/`, `/health/` | GET | No |
| `/contact/`, `/newsletter/` | POST | No |

`/products/` accepts `q`, `category` (slug or ID, repeatable), `min_price`, `max_price`, `on_offer`,
`in_stock`, `requires_prescription`, `page`, `page_size` and `ordering` (`recommended`, `price`, `-price`,
`-rating`, `-created_at`, `name`). Errors always include a `detail` message.

### Admin endpoints

All are under `/api/admin` and need an admin session. Each one checks the person's permissions again.

| Endpoint | Purpose |
|---|---|
| `/auth/login/`, `logout/`, `refresh/`, `me/`, `password/` | Admin session |
| `/dashboard/?days=7`, `30` or `90` | Figures, only for the modules the person may open |
| `/orders/`, `{id}/status/` | Find orders, move them forward or cancel them |
| `/payments/`, `{id}/mark-paid/`, `{id}/refund/` | Payments and refunds |
| `/products/`, `{id}/stock/`, `{id}/images/`, `/categories/` | Catalogue and stock |
| `/customers/` | Customers and their order history; block or unblock |
| `/prescriptions/`, `{id}/file/`, `{id}/review/` | Review prescriptions |
| `/reviews/`, `/articles/`, `/messages/`, `/subscribers/`, `/settings/` | Content |
| `/staff/`, `/roles/`, `/modules/` | Staff accounts. Superusers only |

## Rules the server enforces

- **Prices and totals** are calculated from the database. The browser may send `expected_total`, which only
  stops the order if the price has changed since the customer saw it.
- **Stock** is locked and checked while an order is placed, so the last item cannot be sold twice. Cancelling
  puts it back.
- **Prescription medicines** need an approval for that customer and that medicine, still in date, with enough
  packs left. This is checked when adding to the cart and again at checkout. An order uses up the packs.
- **Sign-in tokens** are kept in `HttpOnly` cookies that scripts cannot read. Requests that change data are
  accepted only from `FRONTEND_ORIGINS`.
- **Uploads** are checked by content, not only by name. Prescriptions are stored in `private_media/` (or in the
  database with `FILE_STORAGE=database`), have no public address, and open only for staff who may see prescriptions. Each opening is logged.
- **Orders** only move forward. A cancelled or delivered order cannot be reopened.
- **Reviews** can be written once per product, after it was delivered.
- **The admin session** is separate from the shop's: other cookies, sent only to `/api/admin/`, lasting 10 hours.
  Neither side accepts the other's tokens. Registering in the shop never creates a staff account.

## Admin

Staff use the dashboard in the frontend, at http://localhost:3000/admin/login. Sign in with the account from
`createsuperuser`. To add someone, open **Staff**, then choose roles, or give access to single modules at
**View** or **Manage** level. Only superusers can open Staff, so nobody can change their own access.

| Role | Can do |
|---|---|
| Superuser | Everything, including staff accounts |
| Pharmacist | Review prescriptions, see orders and products, answer messages |
| Store manager | Products, stock, categories, orders, payments, articles and settings. No access to prescriptions |

- **Forgotten staff password:** a superuser sets a new one under **Staff**. If no superuser can sign in, run
  `.venv\Scripts\python manage.py changepassword EMAIL`.
- **Refunds** are recorded, not sent. With cash on delivery, staff return the money themselves.
- **Product changes** reach the storefront within a few minutes; cart and checkout always use the current values.
- **Django's own admin** at http://127.0.0.1:8000/admin/ still works, with the same accounts and permissions. Use it
  to change what a role may do (**Groups**) and to see who changed what.
- **Pharmacy settings:** delivery charges apply at once. Restart or rebuild the frontend to show changes to the
  name, logo, contact details, hours or delivery text.

## Test

```bat
.venv\Scripts\python manage.py test
```

Tests use a temporary `test_medicare_db` database, never your data. Password reset emails are printed in the
`runserver` window until `EMAIL_HOST` is set.

## Add online payment

Write a class in `orders/payments.py` with the same attributes as `CashOnDelivery`, add it to `METHODS`, and
add the method to `payments` in `frontend/src/config/site.ts`. Mark an order paid only after verifying the
provider's signed confirmation.

## Production

To put the project online with Vercel, Render and TiDB Cloud, follow [docs/DEPLOY.md](../docs/DEPLOY.md). On a server
of your own:

- Set `DEBUG=False`, new values for `SECRET_KEY` and `JWT_SIGNING_KEY`, `ALLOWED_HOSTS`, `FRONTEND_ORIGINS`,
  `FRONTEND_URL` and the email settings.
- Serve over HTTPS with a WSGI server, not `runserver`. Run `collectstatic` and let the web server serve
  `/static/` and `/media/`, but **never** `private_media/`.
- The site and the API may be on different domains: the browser calls the API through the site's own address, and
  Next.js passes the calls on. If both share one host name instead, send only `/api/`, `/static/` and `/media/` to
  Django, because `/admin` belongs to the dashboard.
- Set `CACHE_URL` to a shared Redis server if you run more than one process, or rate limits are counted
  separately in each. Set `NUM_PROXIES` behind a proxy.
- Back up the database, `media/` and `private_media/`, and scan uploads for viruses.
- Run `.venv\Scripts\python manage.py check --deploy`.
