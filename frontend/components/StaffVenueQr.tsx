"use client";

import { useEffect, useMemo, useState } from "react";
import { JoinQrCode } from "@/components/JoinQrCode";
import {
  PHONE_QR_ORIGIN_STORAGE_KEY,
  customerJoinAbsoluteUrl,
  hasConfiguredCustomerPublicUrl,
  isLocalhostDevHostname,
} from "@/lib/customer-url";

type Props = {
  restaurantId: string;
  /** When false, hide the “Phones and localhost” helper (e.g. on dashboard where space is tight). */
  showLocalhostHint?: boolean;
};

export function StaffVenueQr({
  restaurantId,
  showLocalhostHint = true,
}: Props) {
  const [qrPhoneBase, setQrPhoneBase] = useState("");
  /** Avoid SSR/client mismatches: `window`, localStorage, and absolute QR URLs exist only after mount. */
  const [clientReady, setClientReady] = useState(false);

  useEffect(() => {
    try {
      setQrPhoneBase(localStorage.getItem(PHONE_QR_ORIGIN_STORAGE_KEY) ?? "");
    } catch {
      /* ignore */
    }
    setClientReady(true);
  }, []);

  const qrUrl = useMemo(
    () => customerJoinAbsoluteUrl(restaurantId, qrPhoneBase.trim() || null),
    [restaurantId, qrPhoneBase]
  );

  function applyPhoneQrBase() {
    const v = qrPhoneBase.trim().replace(/\/$/, "");
    try {
      if (v) localStorage.setItem(PHONE_QR_ORIGIN_STORAGE_KEY, v);
      else localStorage.removeItem(PHONE_QR_ORIGIN_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setQrPhoneBase(v);
  }

  const showLocalhostBanner =
    clientReady &&
    showLocalhostHint &&
    isLocalhostDevHostname() &&
    !hasConfiguredCustomerPublicUrl();

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full text-center">
        <p className="text-sm font-medium text-zinc-200">
          Guest check-in QR
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Scan to open guest check-in.
        </p>
      </div>

      {!clientReady ? (
        <p className="text-center text-sm text-zinc-400">Preparing QR code…</p>
      ) : (
        <>
          {showLocalhostBanner ? (
            <details className="group w-full rounded-lg border border-cyan-800/70 bg-cyan-950/30 px-3 py-3 text-left text-sm text-cyan-100/90">
              <summary className="cursor-pointer list-none font-medium text-cyan-200">Testing on a phone? Set a network URL</summary>
              <p className="mt-1 text-xs text-cyan-100/80">
                If you are on localhost, paste your LAN URL here (example:
                <code className="ml-1 rounded bg-black/30 px-1">http://192.168.x.x:3000</code>).
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="url"
                  placeholder="http://192.168.x.x:3000"
                  className="min-w-0 flex-1 rounded-lg border border-cyan-900/40 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500"
                  value={qrPhoneBase}
                  onChange={(e) => setQrPhoneBase(e.target.value)}
                />
                <button
                  type="button"
                  onClick={applyPhoneQrBase}
                  className="shrink-0 rounded-lg bg-cyan-700 px-3 py-2 text-sm font-medium text-white hover:bg-cyan-600"
                >
                  Apply to QR
                </button>
              </div>
            </details>
          ) : null}

          <JoinQrCode
            joinUrl={qrUrl}
            caption="Guests scan, enter their details, and join the queue."
          />
        </>
      )}
    </div>
  );
}
