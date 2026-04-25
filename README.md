# QueueLess

QueueLess is a **QR-based digital waitlist** for restaurants: guests scan a code, join the line with minimal friction, see a **live ETA** (rule-based in MVP), and optionally receive **WhatsApp** notifications when their table is ready. Hosts manage the queue from a simple dashboard.

## Features (MVP)

- **Guest (separate light UI)**: scan **QR** → `/join/{restaurantId}` → details → `/status/{visitId}` with live ETA; WhatsApp from the API when configured.
- **Staff (separate dark UI)**: `/` creates a venue and shows a **printable QR**; `/host/{restaurantId}` — live queue, toasts/desktop alerts when the queue grows, walk-ins, **Table ready**, **Seat**, **No-show**.
- **ETA**: \(\text{ETA} \approx \lceil (\text{people ahead} \times \text{avg\_table\_time}) / \text{table\_count} \rceil\) minutes, recomputed on join, seat, cancel, no-show, and expiry sweeps.
- **Notifications**: **Meta WhatsApp Cloud API is optional.** Set `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` to send guest messages; otherwise they are logged only.
- **Setup**: staff home `/` (or `POST /api/restaurants`) — then share QR or links.

## Tech stack

| Layer            | Choice                                      |
|-----------------|---------------------------------------------|
| API             | Python 3.12+, FastAPI, SQLAlchemy 2, slowapi |
| Database        | PostgreSQL (Neon, Supabase, or local)        |
| Frontend        | Next.js (App Router), Tailwind CSS, TanStack Query |
| Messaging       | Meta WhatsApp Cloud API (optional)           |

**Note:** Use **Python 3.12 or 3.13** for the backend. Python 3.14 may lack wheels for some pinned dependencies.

## Repository layout

```
QueueLess/
├── backend/          # FastAPI app (run from this directory)
├── frontend/         # Next.js app
├── docs/
│   └── ARCHITECTURE.md
└── README.md
```

## Prerequisites

- Node.js 20+ and npm
- Python 3.12+ (recommended: 3.12)
- A PostgreSQL database (connection string ready)

## Backend setup

1. Create a database and copy `backend/.env.example` to `backend/.env`.
2. Set `DATABASE_URL` using the **psycopg3** driver, for example:

   `postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME`

3. Create a virtual environment and install dependencies:

   ```bash
   cd backend
   python3.12 -m venv .venv
   source .venv/bin/activate   # Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   ```

4. Run the API:

   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

   Tables are created automatically on startup (`Base.metadata.create_all`).

5. Optional WhatsApp: create a [WhatsApp Business app and Cloud API sender](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started), then set `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` in `backend/.env`. Guests should use **E.164** numbers registered on WhatsApp.

## Frontend setup

1. Copy `frontend/.env.example` to `frontend/.env.local` and set:

   `NEXT_PUBLIC_API_URL=http://localhost:8000`

   For **real phone testing on Wi‑Fi**, use your computer’s LAN IP (see `next dev` → Network), not `localhost`, in both `NEXT_PUBLIC_CUSTOMER_URL` and `NEXT_PUBLIC_API_URL`, and add that frontend origin to **`CORS_ORIGINS`** in `backend/.env`. The staff home page also shows an **“Apply to QR”** helper when you use `localhost`.

2. Install and run:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000), create a restaurant, then use the generated **guest** and **host** links.

## Environment variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL URL with `postgresql+psycopg://...` |
| `CORS_ORIGINS` | Comma-separated origins (e.g. `http://localhost:3000`) |
| `PUBLIC_API_BASE_URL` | Optional; public API base for future link generation |
| `WHATSAPP_ACCESS_TOKEN` | Optional; permanent or long-lived Graph API token for the WhatsApp app |
| `WHATSAPP_PHONE_NUMBER_ID` | Optional; **Phone number ID** from Meta (WhatsApp → API setup) |
| `WHATSAPP_API_VERSION` | Optional; Graph version segment, default `v21.0` |
| `TABLE_READY_GRACE_MINUTES` | Default `10` |
| `REMINDER_BEFORE_EXPIRY_MINUTES` | Default `2` |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Base URL of the FastAPI server |
| `NEXT_PUBLIC_CUSTOMER_URL` | Optional; guest-site origin for QR codes (e.g. `https://wait.example.com`) |

## API summary

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/restaurants` | Create restaurant (MVP onboarding) |
| `GET` | `/api/restaurants/{id}` | Restaurant details |
| `POST` | `/api/join` | Join queue (guest) |
| `GET` | `/api/status/{visit_id}` | Position, ETA, table-ready expiry |
| `POST` | `/api/cancel/{visit_id}` | Leave queue while `waiting` |
| `GET` | `/api/queue/{restaurant_id}` | Host: waiting list with ETAs |
| `POST` | `/api/seat/{visit_id}` | Mark seated |
| `POST` | `/api/add-walkin` | Host: add party |
| `POST` | `/api/no-show/{visit_id}` | Mark no-show |
| `POST` | `/api/notify-ready/{visit_id}` | “Table ready” via WhatsApp Cloud API; starts grace timer |

Rate limits (slowapi): join and walk-in endpoints are limited per IP (see code).

## Testing

- **API**: Import the app into Postman or use `curl` against `http://localhost:8000/docs` (Swagger UI).
- **UI**: Manual flows on `/`, `/join/...`, `/status/...`, `/host/...`.
- **Queue simulation**: Open two browsers; join multiple parties and observe ETA changes as the host seats or cancels entries.

## Deployment

- **Frontend**: Vercel — set `NEXT_PUBLIC_API_URL` to the public API URL.
- **Backend**: Railway, Render, or similar — set `DATABASE_URL`, `CORS_ORIGINS` (your Vercel domain), and WhatsApp vars if you send messages.
- **Database**: Neon or Supabase PostgreSQL.

## Live URLs

- **Frontend**: [https://frontend-nu-virid-79.vercel.app](https://frontend-nu-virid-79.vercel.app)
- **Backend API**: [https://queueless-qr-based-digital-waitlist-for.onrender.com](https://queueless-qr-based-digital-waitlist-for.onrender.com)

Further diagrams and flow details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
