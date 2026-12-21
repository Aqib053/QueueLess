# Deploying QueueLess on Vercel (two projects)

Both apps live in one repo, so create **two Vercel projects** from it.

## 0. Prereqs
- A Postgres URL — **Supabase** (Project → Connect → *Transaction pooler*, port 6543) or any Postgres with a pooled connection string. Replace `[YOUR-PASSWORD]` in the string.
- A Clerk application (staff sign-in).
- A Telegram bot from [@BotFather](https://t.me/BotFather) → token + username.

## 1. Backend project
- Import repo → **Root Directory: `backend`**. Pushes to `main` then deploy automatically. Vercel auto-detects FastAPI from `main.py` (no `vercel.json` needed — a rewrite to `api/index.py` breaks routing because the function sees `/api/index` as the path).
- Environment variables:

| Name | Value |
|---|---|
| `DATABASE_URL` | Supabase transaction-pooler URL (`postgresql://…` is auto-rewritten to psycopg3) |
| `CORS_ORIGINS` | your frontend URL, e.g. `https://queueless.vercel.app` |
| `CLERK_JWKS_URL` | `https://<clerk-domain>/.well-known/jwks.json` |
| `CLERK_ISSUER` | `https://<clerk-domain>` |
| `TELEGRAM_BOT_TOKEN` | from BotFather |
| `TELEGRAM_BOT_USERNAME` | bot username, no `@` |
| `TELEGRAM_WEBHOOK_SECRET` | any long random string |
| `APP_TIMEZONE` | e.g. `Asia/Kolkata` |

- Deploy, then check `https://<backend>/health` → `{"status":"ok"}`.

## 2. Register the Telegram webhook (once, after backend deploy)
```bash
cd backend
TELEGRAM_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... \
  python scripts/set_telegram_webhook.py https://<backend>.vercel.app
```

## 3. Frontend project
- Import repo → **Root Directory: `frontend`** → Next.js. Pushes to `main` deploy automatically; other branches get preview URLs (add them to `CORS_ORIGINS` and set the env vars for Preview too).
- Environment variables: `NEXT_PUBLIC_API_URL` (backend URL), `NEXT_PUBLIC_CUSTOMER_URL` (this project's URL),
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`.
- In Clerk, add the frontend domain to allowed origins/redirects.

## Notes
- Rate limits are in-memory per serverless instance (soft guard).
- Schema is created/patched automatically on the first request (`db/migrate.py`).
