# Put MediCare online

| Part | Host | Plan |
|---|---|---|
| Shop and admin dashboard (`frontend/`) | Vercel | Hobby (free) |
| API (`backend/`) | Render | Free |
| Database | TiDB Cloud Starter, which works like MySQL | Free |

Follow the steps in this order: the API needs the database, and the shop reads its products from the API while
it is being built.

## 1. Database: TiDB Cloud

1. Sign up at https://tidbcloud.com and create a **Starter** instance, in its **MySQL-compatible** mode. Choose
   Singapore if it is offered, because the API runs there.
2. Press **Connect**, then **Generate Password**. Keep the window open: you need **Host**, **Username** (it
   contains a dot, such as `abc123.root`) and **Password**.

There is nothing to create by hand. The API makes its own database and tables.

## 2. API: Render

1. Sign in at https://dashboard.render.com with GitHub.
2. Choose **New > Blueprint** and pick this repository. Render reads `render.yaml` and asks for these values:

   | Name | Value |
   |---|---|
   | `DB_HOST`, `DB_USER`, `DB_PASSWORD` | From step 1 |
   | `FRONTEND_URL` | `https://medicare.vercel.app` for now. Corrected in step 4 |
   | `ADMIN_EMAIL` | Your email address, for signing in to the dashboard |
   | `ADMIN_PASSWORD` | A new, long password |

3. Press **Deploy Blueprint** and wait until the service is **Live**.
4. Open `https://YOUR-SERVICE.onrender.com/api/health/`. It should show `"database": "ok"`.

The first start adds the pharmacy's details and products from `backend/core/shop`, and the sample articles. Set `SEED_DEMO` to `False` first if you do not want them, but then add
at least one product and one article before step 3, because the shop cannot be built empty.

## 3. Shop: Vercel

1. Open the health page from step 2 again, so that the API is awake.
2. Sign in at https://vercel.com with GitHub, choose **Add New > Project** and import this repository.
3. Set **Root Directory** to `frontend`.
4. Under **Environment Variables** add `NEXT_PUBLIC_API_URL` = `https://YOUR-SERVICE.onrender.com/api`
5. Press **Deploy**.

## 4. Connect the two

1. Copy the shop's address from Vercel, such as `https://medicare-abc.vercel.app`.
2. On Render, open the service, then **Environment**. Set `FRONTEND_URL` to that address, without a slash at
   the end, and save. Render restarts the API.

3. Open `/admin/login` on the shop's address and sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Then delete
   `ADMIN_PASSWORD` on Render: it is used only once.

If the shop says "This request did not come from a trusted website", `FRONTEND_URL` does not match its address exactly.

## Good to know

- **Sleep:** a free Render service stops after 15 minutes without visitors. The next sign-in or order then waits about
  a minute. Pages that only show products stay fast, because Vercel keeps copies. A paid Render plan does not sleep.
- **Email:** Render's free plan blocks the ports used to send email. Password reset messages are written to the
  service's log instead. To send them, use a paid plan and set the `EMAIL_*` values, see `backend/.env.example`.
- **Files:** pictures and prescriptions are kept in the database (`FILE_STORAGE=database`), because Render's free
  plan empties its disk on every restart.
- **Updates:** both hosts deploy again after every push to `main`. If a push changes both parts, check that Vercel's
  build did not run before the API was ready. If it did, press **Redeploy**.
- **Pharmacy details:** after changing the name, logo or contact details in the dashboard, press **Redeploy** on Vercel.
- **Your own domain:** after adding it on Vercel, set it as `FRONTEND_URL` on Render, and as `NEXT_PUBLIC_SITE_URL`
  on Vercel.
- **Before selling real medicines:** check the terms of the free plans, which may not allow business use, and the rules
  for online pharmacies. Replace the sample details, policies and products, and set `demoMode: false` in
  `frontend/src/config/site.ts`.
