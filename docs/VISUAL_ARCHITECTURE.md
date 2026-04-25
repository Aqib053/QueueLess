# QueueLess Visual Architecture

## High-level system architecture

```mermaid
flowchart LR
  Guest[Guest User<br/>Mobile Browser]
  Host[Host/Staff User<br/>Desktop Browser]

  subgraph FE["Frontend (Next.js App Router)"]
    GuestUI["Guest Routes<br/>/join/[restaurantId]<br/>/status/[visitId]"]
    HostUI["Host Routes<br/>/<br/>/host/[restaurantId]"]
    Query["TanStack Query<br/>Polling + Server State"]
    QR["QR Generator<br/>qrcode.react"]
    Auth["Clerk Auth<br/>(Host Sign-in Flow)"]
  end

  subgraph API["Backend API (FastAPI)"]
    Routes["REST Routes<br/>customer / host / restaurants"]
    QueueService["Queue Service<br/>FIFO + business actions"]
    ETA["ETA Service<br/>Rule-based calculation"]
    Notify["Notification Service<br/>WhatsApp integration"]
    Limiter["slowapi Rate Limiter"]
  end

  DB[(PostgreSQL)]
  WA[Meta WhatsApp Cloud API<br/>(optional)]

  Guest --> GuestUI
  Host --> HostUI

  GuestUI --> Query
  HostUI --> Query
  HostUI --> QR
  HostUI --> Auth

  Query --> Routes
  Routes --> Limiter
  Routes --> QueueService
  QueueService --> ETA
  QueueService --> Notify
  QueueService --> DB
  Notify --> WA
```

## Request and data flow

```mermaid
sequenceDiagram
  participant G as Guest
  participant F as Next.js Frontend
  participant B as FastAPI Backend
  participant D as PostgreSQL
  participant W as WhatsApp Cloud API

  G->>F: Scan QR and open /join/{restaurantId}
  F->>B: POST /api/join
  B->>D: Insert visit (status=waiting)
  B->>B: Compute ETA (people ahead, avg_table_time, table_count)
  B-->>F: visitId + initial ETA
  opt WhatsApp configured
    B->>W: Send join confirmation
  end

  loop Polling status
    F->>B: GET /api/status/{visitId}
    B->>D: Fetch visit + queue context
    B-->>F: position + ETA + status
  end

  participant H as Host UI
  H->>F: Mark table ready / seat / no-show
  F->>B: Host action endpoint
  B->>D: Update visit status + timestamps
  opt Table-ready notification
    B->>W: Send ready/reminder message
  end
```

## Tech stack used in this project

| Layer | Technology |
|---|---|
| Frontend framework | Next.js `16.2.4` (App Router) |
| UI runtime | React `19`, React DOM `19` |
| Client server-state | TanStack Query `5.100.1` |
| Auth (frontend dependency) | Clerk (`@clerk/nextjs` `7.2.7`) |
| Styling | Tailwind CSS `3.4.1` |
| QR rendering | `qrcode.react` `4.2.0` |
| Notifications in UI | `sonner` `2.0.7` |
| Backend framework | FastAPI `0.115.6` |
| ASGI server | Uvicorn `0.32.1` |
| ORM | SQLAlchemy `2.0.36` |
| Validation/settings | Pydantic `2.10.3`, pydantic-settings `2.6.1` |
| Database driver | psycopg `3.2.13` |
| HTTP client (integrations) | httpx `0.28.1` |
| API rate limiting | slowapi `0.1.9` |
| Primary database | PostgreSQL |
| External messaging | Meta WhatsApp Cloud API (optional) |
| Deployment target (documented) | Frontend on Vercel; backend on Railway/Render; DB on Neon/Supabase |

## Key architecture notes

- The frontend is split by route groups for guest and host experiences.
- The backend keeps queue and ETA logic server-side, which prevents client-side tampering.
- WhatsApp messaging is optional and degrades gracefully to logging when credentials are absent.
- Queue status is designed for near real-time UX through client polling and server recomputation.
