# QueueLess — Architecture

## System diagram

```mermaid
graph TD
  User[Guest / Host browser]
  Frontend[Next.js frontend]
  Backend[FastAPI backend]
  Database[(PostgreSQL)]
  Notification[Telegram Bot API]

  User --> Frontend
  Frontend --> Backend
  Backend --> Database
  Backend --> Notification
```

## Backend flow

```mermaid
graph TD
  Routes[FastAPI routes]
  Services[Services: queue, ETA, notifications]
  DB[(SQLAlchemy / PostgreSQL)]

  Routes --> Services
  Services --> DB
  Services --> ETA[ETA calculator]
```

## Modules (backend)

- **`main.py`** — App factory, CORS, rate limiting, router includes, table creation on lifespan startup.
- **`routes/`** — HTTP layer: customer (`/api/join`, `/api/status`, `/api/cancel`), host (`/api/queue`, `/api/seat`, `/api/add-walkin`, `/api/no-show`, `/api/notify-ready`), restaurants (`/api/restaurants`).
- **`models/`** — SQLAlchemy models: `Restaurant`, `Visit` (status: `waiting`, `seated`, `cancelled`, `expired`, `no_show`).
- **`schemas/`** — Pydantic request/response models.
- **`services/queue_service.py`** — FIFO ordering, ETA assembly, seat/cancel/no-show, table-ready timestamp, grace-period expiry sweep, reminder notification hook.
- **`services/eta.py`** — Rule-based ETA from PRD: \((\text{people ahead} \times \text{avg\_table\_time}) / \text{table\_count}\).
- **`services/notification.py`** — Telegram Bot API client (5 s timeout, no retries, never raises); logs when no token is set.
- **`routes/telegram.py`** — webhook (secret-token checked) that links a Telegram chat to a visit from `/start <visit_id>`.
- **`core/auth.py`** — verifies Clerk JWTs (RS256/JWKS); `require_staff` guards host routes, which are scoped to `Restaurant.owner_id`.
- **`db/migrate.py`** — idempotent `create_all` + `ADD COLUMN` sync (no Alembic yet).

## Data model

- **`restaurants`**: `id`, `name`, `location`, `avg_table_time` (minutes), `table_count`.
- **`visits`**: `id`, `restaurant_id`, `name`, `phone`, `party_size`, `status`, `join_time`, `seat_time`, `table_ready_at`, `reminder_sent_at`.

**People ahead** for a waiting visit is the sum of `party_size` for all strictly prior visits in FIFO order (`join_time`, then `id`).

## Frontend

- **Route groups**: `(guest)` — light UI for **`/join`**, **`/status`** (QR / phone flow); `(host)` — dark staff UI for **`/`** (venue setup + QR) and **`/host/[id]`** (queue).
- **QR**: encodes `NEXT_PUBLIC_CUSTOMER_URL` + `/join/{id}` when set, else current origin.
- **Staff alerts**: toasts (+ optional browser notifications) when queue length increases; guest Telegram alerts are server-driven.
- **TanStack Query** polls status and queue.
- **API base** from `NEXT_PUBLIC_API_URL`.

## Notifications and business rules

1. Guest taps **Get Telegram alerts** on the status page → bot `/start <visit_id>` → chat linked, confirmation with position/ETA.
2. On **notify-ready**: set `table_ready_at`, Telegram "table is ready", start **10-minute** grace (configurable).
3. Before expiry: one **reminder** (`reminder_sent_at`).
4. If grace elapses while still `waiting`: status → `expired` (swept on read paths and host queue fetch).

## Security notes

- Staff routes require a Clerk session token and are owner-scoped (other owners' ids return 404). Audit `actor` is the verified user id.
- Guest routes are anonymous; visit/venue UUIDs are unguessable but not secret-grade. Rate limits are per serverless instance (soft).
- Telegram webhook rejects requests without the shared secret header.
- Known gaps: no Alembic migrations, no multi-staff roles per venue.

## Deployment topology

- Browser → **Vercel** frontend project (Next.js).
- Frontend → **Vercel** backend project (FastAPI as a Python function).
- Backend → **Supabase** PostgreSQL; Backend ↔ **Telegram** Bot API (webhook in, sendMessage out).
