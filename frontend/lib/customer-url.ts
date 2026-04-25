/**
 * Guest-app origin encoded in QR codes (Next.js on :3000, not the API).
 *
 * 1. `qrOriginOverride` — manual base from staff UI (localStorage)
 * 2. `NEXT_PUBLIC_CUSTOMER_URL` — production / tunnel
 * 3. `window.location.origin` — when staff is already on LAN (`http://192.168.x.x:3000`)
 *
 * If staff is on a LAN hostname but `NEXT_PUBLIC_CUSTOMER_URL` still points at
 * localhost, we use the page origin so phones on Wi‑Fi open the right host.
 */
export function customerJoinPath(restaurantId: string): string {
  return `/join/${restaurantId}`;
}

export const PHONE_QR_ORIGIN_STORAGE_KEY = "queueless_phone_qr_origin";

const LOOPBACK_ORIGIN =
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/i;

function resolveGuestAppOrigin(qrOriginOverride?: string | null): string {
  const override = qrOriginOverride?.trim().replace(/\/$/, "") || "";
  if (override) return override;

  const fromEnv =
    process.env.NEXT_PUBLIC_CUSTOMER_URL?.trim().replace(/\/$/, "") || "";

  if (typeof window !== "undefined") {
    const h = window.location.hostname;
    const pageIsLoopback = h === "localhost" || h === "127.0.0.1";
    if (!pageIsLoopback) {
      if (!fromEnv || LOOPBACK_ORIGIN.test(fromEnv)) {
        return window.location.origin;
      }
      return fromEnv;
    }
  }

  if (fromEnv) return fromEnv;
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

export function customerJoinAbsoluteUrl(
  restaurantId: string,
  qrOriginOverride?: string | null
): string {
  const origin = resolveGuestAppOrigin(qrOriginOverride);
  const path = customerJoinPath(restaurantId);
  return origin ? `${origin}${path}` : path;
}

export function isLocalhostDevHostname(): boolean {
  if (typeof window === "undefined") return false;
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1";
}

/** True when a non-loopback public guest URL is configured (production / tunnel). */
export function hasConfiguredCustomerPublicUrl(): boolean {
  const v = process.env.NEXT_PUBLIC_CUSTOMER_URL?.trim();
  if (!v) return false;
  return !LOOPBACK_ORIGIN.test(v);
}
