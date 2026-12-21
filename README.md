# QueueLess

QR-based digital waitlist for restaurants. Guests scan a code, join the line in seconds, see a **live position + ETA**, and get a **Telegram alert** the moment their table is ready. Staff run the queue from a dark, real-time dashboard.

## Flow

1. **Staff** sign in (Clerk) → `/setup` → create a venue → print the QR.
2. **Guest** scans the QR → `/join/{venueId}` → name + party size → `/status/{visitId}`.
3. Guest taps **Get Telegram alerts** (deep link `t.me/<bot>?start=<visitId>`); the bot links their chat to the visit.
4. **Staff** `/host/{venueId}`: **Table ready** (Telegram ping + 10‑min hold timer), **Seat**, **No-show** (5 s undo), walk-ins, metrics, audit log, CSV export, and **Settings** (name, location, table count, average table time). On phone and iPad the dashboard switches to a bottom tab bar (Queue / Add / QR / Log).

ETA ≈ ⌈(people ahead × avg table time) ÷ table count⌉ minutes, recomputed on every change.

## Stack

| Layer | Choice |
|---|---|
| API | Python 3.12, FastAPI, SQLAlchemy 2, slowapi, PyJWT |
| DB | PostgreSQL (Supabase, transaction pooler) |
| Frontend | Next.js 16 (App Router), Tailwind, TanStack Query, Clerk, sonner |
| Alerts | Telegram Bot API (webhook) |
| Hosting | Vercel (two projects: `backend/`, `frontend/`) |

## Repo layout

```
backend/    FastAPI app (main.py = Vercel entrypoint), tests/
frontend/   Next.js app
docs/       ARCHITECTURE.md, DEPLOY.md, DEMO.md
CLAUDE.md   Notes for AI coding agents working in this repo
```

## Local development

**Backend** (Python 3.12):
```bash
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env        # set DATABASE_URL; AUTH_DISABLED=true for quick local runs
uvicorn main:app --reload --port 8000
pytest -q                   # tests use SQLite, no Postgres needed
```

**Frontend**:
```bash
cd frontend
cp .env.example .env.local  # add Clerk keys
npm install && npm run dev  # http://localhost:3000
```
`/api/*` is proxied to `http://127.0.0.1:8000` in dev (override with `QUEUELESS_API_REWRITE`). For phone testing on Wi‑Fi use your LAN IP and add that origin to `CORS_ORIGINS`.

**Telegram locally**: Telegram needs a public HTTPS webhook — use the deployed backend, or tunnel (`cloudflared`/`ngrok`) and run `python scripts/set_telegram_webhook.py <public-url>`.

## Environment

Backend (`backend/.env`): `DATABASE_URL`, `CORS_ORIGINS`, `CLERK_JWKS_URL`, `CLERK_ISSUER`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`, `APP_TIMEZONE` (default `Asia/Kolkata`), `TABLE_READY_GRACE_MINUTES` (10), `REMINDER_BEFORE_EXPIRY_MINUTES` (2), `AUTH_DISABLED` (**dev only**).

Frontend (`frontend/.env.local`): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_CUSTOMER_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, optional `NEXT_PUBLIC_DEMO_RESTAURANT_ID`.

## API

Guest (anonymous): `POST /api/join` (name, party size, optional phone), `GET /api/status/{visit}`, `POST /api/cancel/{visit}`, `GET /api/restaurants/{id}`.
Telegram: `POST /api/telegram/webhook` (secret-token header).
Staff (Clerk bearer token, owner-scoped): `POST /api/restaurants`, `PATCH /api/restaurants/{id}`, `GET /api/my-restaurants`, `GET /api/queue/{venue}`, `GET /api/metrics/{venue}`, `GET /api/audit/{venue}`, `POST /api/seat|no-show|notify-ready/{visit}`, `POST /api/add-walkin`.

Interactive docs at `/docs`.

## Deploy & demo

- [docs/DEPLOY.md](docs/DEPLOY.md) — Vercel setup (backend + frontend), Telegram webhook.
- [docs/DEMO.md](docs/DEMO.md) — 3‑minute demo script.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — design notes.

## Workflow

Work on a branch → PR to `main` → CI (pytest, tsc, eslint, `next build`) → squash merge.
Merging to `main` deploys both Vercel projects through the GitHub integration; other branches get preview URLs.
