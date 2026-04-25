# QueueLess — Architecture

## System diagram

```mermaid
graph TD
  User[Guest / Host browser]
  Frontend[Next.js frontend]
  Backend[FastAPI backend]
  Database[(PostgreSQL)]
  Notification[Meta WhatsApp Cloud API]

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
- **`services/notification.py`** — Optional **Meta WhatsApp Cloud API** (`graph.facebook.com`); retries; logs when `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` are missing.

## Data model

- **`restaurants`**: `id`, `name`, `location`, `avg_table_time` (minutes), `table_count`.
- **`visits`**: `id`, `restaurant_id`, `name`, `phone`, `party_size`, `status`, `join_time`, `seat_time`, `table_ready_at`, `reminder_sent_at`.

**People ahead** for a waiting visit is the sum of `party_size` for all strictly prior visits in FIFO order (`join_time`, then `id`).

## Frontend

- **Route groups**: `(guest)` — light UI for **`/join`**, **`/status`** (QR / phone flow); `(host)` — dark staff UI for **`/`** (venue setup + QR) and **`/host/[id]`** (queue).
- **QR**: encodes `NEXT_PUBLIC_CUSTOMER_URL` + `/join/{id}` when set, else current origin.
- **Staff alerts**: toasts (+ optional browser notifications) when queue length increases; guest WhatsApp remains server-driven.
- **TanStack Query** polls status and queue.
- **API base** from `NEXT_PUBLIC_API_URL`.

## Notifications and business rules

1. On **join** (if phone present): confirmation **WhatsApp** with rough position and ETA (when Cloud API is configured).
2. On **notify-ready**: set `table_ready_at`, WhatsApp “table is ready”, start **10-minute** grace (configurable).
3. Before expiry: optional **reminder** WhatsApp once (`reminder_sent_at`).
4. If grace elapses while still `waiting`: status → `expired` (checked on read paths and host queue fetch).

## Security notes (MVP)

- Input validation via Pydantic; rate limiting on sensitive `POST` routes.
- No host authentication in MVP (restaurant ID is the “secret link”); production should add staff login and scoped tokens.

## Deployment topology

- Browser → **Vercel** (static/SSR frontend).
- Frontend → **Railway / Render** (FastAPI).
- FastAPI → **Neon / Supabase** (PostgreSQL).
- FastAPI → **Meta WhatsApp Cloud API** (optional).
