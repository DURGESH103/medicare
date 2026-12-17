# MediCare

A pharmacy website in two parts that communicate over a REST API.

| Folder | What it is | Runs at |
|---|---|---|
| [frontend/](frontend/README.md) | Next.js storefront and admin dashboard | http://localhost:3000 |
| [backend/](backend/README.md) | Django REST API, using MySQL | http://127.0.0.1:8000 |

## Start it

Set up the [backend](backend/README.md#set-up) once. After that, double-click `start.bat`:
it updates the database, then starts both parts. Or use two terminals and start Django first,
because the storefront reads its products and pharmacy details from it.

```bat
rem Terminal 1
cd backend
.venv\Scripts\python manage.py runserver

rem Terminal 2 (run npm install the first time)
cd frontend
npm run dev
```

| Page | Address |
|---|---|
| Storefront | http://localhost:3000 |
| Admin dashboard | http://localhost:3000/admin/login |
| Django's own admin (fallback) | http://127.0.0.1:8000/admin/ |
| API documentation | http://127.0.0.1:8000/api/docs/ |

After updating the code, run `.venv\Scripts\python manage.py migrate` in `backend/` before starting Django.

Never commit `backend/.env`, `frontend/.env.local`, `backend/media/` or `backend/private_media/`. Each
folder's `.gitignore` already excludes them.

To put it online, follow [docs/DEPLOY.md](docs/DEPLOY.md).
