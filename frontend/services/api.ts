const LOOPBACK_API = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/i;

/**
 * Base URL for browser `fetch` to FastAPI.
 *
 * - **Same-origin `/api/...` (empty string)** — Next.js rewrites to FastAPI (`next.config.ts`).
 *   Use this on a LAN URL or phone so traffic stays on :3000 (no firewall/CORS issues to :8000).
 * - **Direct URL** — set `NEXT_PUBLIC_API_URL` to your public API (production) or to
 *   `http://YOUR_LAN:8000` if you disable the rewrite pattern.
 */
export function getApiBase(): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, "") || "";

  if (typeof window !== "undefined") {
    const h = window.location.hostname;
    const pageIsLoopback = h === "localhost" || h === "127.0.0.1";
    const envTargetsLoopback = !fromEnv || LOOPBACK_API.test(fromEnv);

    if (!pageIsLoopback && envTargetsLoopback) {
      return "";
    }

    if (!pageIsLoopback && fromEnv && !LOOPBACK_API.test(fromEnv)) {
      return fromEnv;
    }

    if (pageIsLoopback && fromEnv) {
      return fromEnv;
    }

    if (pageIsLoopback) {
      return "";
    }

    return "";
  }

  return fromEnv || "http://127.0.0.1:8000";
}

type TokenGetter = () => Promise<string | null>;
let tokenGetter: TokenGetter | null = null;

/** Registered once by <AuthTokenBridge/>; staff API calls then send the Clerk session token. */
export function setAuthTokenGetter(fn: TokenGetter | null) {
  tokenGetter = fn;
}

async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const base = getApiBase();
  const token = tokenGetter ? await tokenGetter().catch(() => null) : null;
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers || {}),
      },
    });
  } catch (e) {
    if (e instanceof TypeError) {
      const where =
        base === ""
          ? "this app via /api (Next.js proxy → FastAPI). Start uvicorn on port 8000 and restart `npm run dev`."
          : `${base} (check uvicorn --host 0.0.0.0 and CORS).`;
      throw new Error(`Cannot reach API at ${where}`);
    }
    throw e;
  }
  if (!res.ok) {
    let detail: string = res.statusText;
    try {
      const body = await res.json();
      const d = body?.detail;
      if (d != null) {
        detail = Array.isArray(d)
          ? d
              .map((item: { msg?: string }) =>
                typeof item?.msg === "string" ? item.msg : JSON.stringify(item)
              )
              .join("; ")
          : String(d);
      }
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export type Restaurant = {
  id: string;
  name: string;
  location: string | null;
  avg_table_time: number;
  table_count: number;
  seats_per_table: number;
};

export type DiningTable = {
  id: string;
  number: number;
  seats: number;
  status: "free" | "occupied";
  visit_id: string | null;
};

export type Visit = {
  id: string;
  restaurant_id: string;
  name: string;
  phone: string | null;
  party_size: number;
  status: string;
  join_time: string;
  seat_time: string | null;
  table_ready_at: string | null;
  telegram_linked: boolean;
};

export type VisitStatus = {
  visit: Visit;
  queue_position: number;
  people_ahead: number;
  eta_minutes: number;
  table_ready_expires_at: string | null;
  restaurant_name: string | null;
  telegram_link: string | null;
};

export type QueueEntry = {
  visit: Visit;
  queue_position: number;
  people_ahead: number;
  eta_minutes: number;
};

export type HostMetrics = {
  joined_today: number;
  handled_today: number;
  seated_today: number;
  dropped_today: number;
};

export type AuditLogEntry = {
  id: string;
  restaurant_id: string;
  visit_id: string | null;
  action: "table_ready" | "seated" | "no_show" | "walk_in" | string;
  guest_name: string;
  actor: string | null;
  created_at: string;
};

// The server derives the audit actor from the verified token; the arg is kept for call-site compat.
function staffActorHeaders(_actor?: string): HeadersInit {
  return {};
}

export function createRestaurant(body: {
  name: string;
  location?: string;
  avg_table_time: number;
  table_count: number;
  seats_per_table: number;
}) {
  return apiFetch<Restaurant>("/api/restaurants", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getMyRestaurants() {
  return apiFetch<Restaurant[]>("/api/my-restaurants");
}

export function getRestaurant(id: string) {
  return apiFetch<Restaurant>(`/api/restaurants/${id}`);
}

export function joinQueue(body: {
  restaurant_id: string;
  name: string;
  phone?: string;
  party_size: number;
}) {
  return apiFetch<Visit>("/api/join", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getVisitStatus(visitId: string) {
  return apiFetch<VisitStatus>(`/api/status/${visitId}`);
}

export function cancelVisit(visitId: string) {
  return apiFetch<Visit>(`/api/cancel/${visitId}`, { method: "POST" });
}

export function getQueue(restaurantId: string) {
  return apiFetch<QueueEntry[]>(`/api/queue/${restaurantId}`);
}

export function getTables(restaurantId: string) {
  return apiFetch<DiningTable[]>(`/api/tables/${restaurantId}`);
}

export function setTableStatus(tableId: string, status: "free" | "occupied") {
  return apiFetch<DiningTable>(`/api/tables/${tableId}/status`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

export function getHostMetrics(restaurantId: string) {
  return apiFetch<HostMetrics>(`/api/metrics/${restaurantId}`);
}

export function getAuditLogs(restaurantId: string) {
  return apiFetch<AuditLogEntry[]>(`/api/audit/${restaurantId}`);
}

export function seatVisit(visitId: string, actor?: string) {
  return apiFetch<Visit>(`/api/seat/${visitId}`, {
    method: "POST",
    headers: staffActorHeaders(actor),
  });
}

export function notifyTableReady(visitId: string, actor?: string) {
  return apiFetch<Visit>(`/api/notify-ready/${visitId}`, {
    method: "POST",
    headers: staffActorHeaders(actor),
  });
}

export function markNoShow(visitId: string, actor?: string) {
  return apiFetch<Visit>(`/api/no-show/${visitId}`, {
    method: "POST",
    headers: staffActorHeaders(actor),
  });
}

export function addWalkIn(body: {
  restaurant_id: string;
  name: string;
  phone?: string;
  party_size: number;
}, actor?: string) {
  return apiFetch<Visit>("/api/add-walkin", {
    method: "POST",
    body: JSON.stringify(body),
    headers: staffActorHeaders(actor),
  });
}
