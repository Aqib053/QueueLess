# QueueLess

QR-based restaurant waitlist. Guests scan a QR, join the line, see live position and ETA, get Telegram alerts. Staff run the queue from a dashboard.

## Layout
- `backend/` FastAPI (`main.py` is the Vercel entrypoint; no `vercel.json`). `routes/` (customer, host, restaurants, telegram), `services/` (queue, eta, notification), `models/`, `schemas/`, `core/auth.py` (Clerk JWT), `db/` (session, `migrate.py`), `tests/` (pytest on SQLite).
- `frontend/` Next.js 16 App Router + Tailwind 3 + TanStack Query + Clerk. Route groups: `(marketing)` landing, `(guest)` join/status, `(host)` setup + dashboard. `services/api.ts` is the only API client. `proxy.ts` protects `/setup` and `/host`.
- `docs/` DEPLOY, DEMO, ARCHITECTURE.

## Commands
```bash
cd backend && source .venv/bin/activate && uvicorn main:app --reload --port 8000
cd backend && pytest -q
cd frontend && npm run dev          # :3000
cd frontend && npx tsc --noEmit && npx eslint .
cd frontend && npm run build        # needs Clerk keys (dummy ones work)
```

## Rules
- Branch → PR → CI green → squash merge. Never push to `main`. Merging to `main` auto-deploys both Vercel projects (Root Directory `frontend` / `backend`). Do not run `vercel deploy` from the CLI.
- Secrets live only in gitignored `backend/.env`, `frontend/.env.local`, and Vercel env vars. Never commit them or paste them into PRs.
- `AUTH_DISABLED=true` is local-dev only. Never set it in production.
- No Alembic: schema changes go in `db/migrate.py` as idempotent `ADD COLUMN` plus `create_all`.
- Supabase pooler (port 6543) needs `prepare_threshold=None` (already set in `db/session.py`).
- Host routes are owner-scoped (`Restaurant.owner_id`); return 404 for other owners.
- Keep the palette: dark zinc + cyan. UI must work on phone and iPad: 44px touch targets, no hover-only actions.
- User-facing copy: plain and specific. No marketing filler or AI-sounding phrasing.
- The 3D floor plan / table model lives in PR #13 (`feat/floor-3d`) and is intentionally unmerged.
