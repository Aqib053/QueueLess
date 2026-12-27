"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cancelVisit, getVisitStatus } from "@/services/api";

function ReadyBanner({ expiresAt }: { expiresAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const msLeft = Math.max(0, new Date(expiresAt).getTime() - now);
  const mm = Math.floor(msLeft / 60000);
  const ss = String(Math.floor((msLeft % 60000) / 1000)).padStart(2, "0");
  return (
    <div className="mt-5 animate-pulse rounded-xl border border-emerald-500/60 bg-emerald-950/40 px-4 py-4 text-center shadow-[0_0_40px_rgba(16,185,129,0.25)]">
      <p className="text-2xl font-semibold text-emerald-200">
        🍽️ Your table is ready!
      </p>
      <p className="mt-1 text-base text-emerald-100/90">
        Head to the host stand — we&apos;re holding it for
      </p>
      <p className="text-4xl font-semibold tabular-nums text-white">
        {mm}:{ss}
      </p>
    </div>
  );
}

export function StatusClient({ visitId }: { visitId: string }) {
  const qc = useQueryClient();
  const prevTableReadyRef = useRef(false);
  const [notifyPermission, setNotifyPermission] = useState<
    NotificationPermission | "unsupported" | null
  >(null);

  const q = useQuery({
    queryKey: ["status", visitId],
    queryFn: () => getVisitStatus(visitId),
    refetchInterval: (query) => {
      const s = query.state.data?.visit.status;
      return s === "waiting" ? 4_000 : false;
    },
  });

  useEffect(() => {
    prevTableReadyRef.current = false;
  }, [visitId]);

  useEffect(() => {
    if (typeof Notification === "undefined") {
      setNotifyPermission("unsupported");
    } else {
      setNotifyPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (!q.data) return;
    const { visit, table_ready_expires_at } = q.data;
    const waiting = visit.status === "waiting";
    const readyNow = Boolean(waiting && table_ready_expires_at);

    if (readyNow && !prevTableReadyRef.current) {
      if (
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        try {
          new Notification("QueueLess — your table is ready", {
            body: "Head back to the host stand — your table is waiting.",
            tag: `queueless-ready-${visitId}`,
          });
        } catch {
          /* ignore */
        }
      }
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        try {
          navigator.vibrate([180, 80, 180]);
        } catch {
          /* ignore */
        }
      }
    }
    prevTableReadyRef.current = readyNow;
  }, [q.data, visitId]);

  useEffect(() => {
    const v = q.data?.visit;
    if (!v || v.status === "waiting") return;
    try {
      const key = `queueless_guest_join_guard_v1:${v.restaurant_id}`;
      const raw = localStorage.getItem(key);
      if (raw && (JSON.parse(raw) as { visitId?: string }).visitId === v.id) {
        localStorage.removeItem(key);
      }
    } catch {
      /* ignore */
    }
  }, [q.data?.visit]);

  const cancelM = useMutation({
    mutationFn: () => cancelVisit(visitId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["status", visitId] }),
  });

  if (q.isLoading) {
    return (
      <div className="card-surface bg-zinc-900/80 p-6 text-base text-zinc-300">
        Loading status…
      </div>
    );
  }

  if (q.isError || !q.data) {
    return (
      <div className="card-surface bg-zinc-900/80 p-6 text-base text-rose-300">
        {q.error instanceof Error ? q.error.message : "Could not load status"}
      </div>
    );
  }

  const { visit, queue_position, eta_minutes, table_ready_expires_at } = q.data;
  const waiting = visit.status === "waiting";
  const readyNow = Boolean(waiting && table_ready_expires_at);
  const restaurantName = q.data.restaurant_name ?? "the restaurant";

  // Finished states: a short result card instead of the live queue view.
  if (!waiting) {
    const ended = {
      seated: {
        tone: "border-emerald-900/60 bg-emerald-950/30 text-emerald-200",
        icon: "✓",
        title: "You're seated",
        body: `Enjoy your meal at ${restaurantName}.`,
        again: false,
      },
      cancelled: {
        tone: "border-zinc-700 bg-zinc-900 text-zinc-200",
        icon: "–",
        title: "You left the line",
        body: "Your spot has been released. You can join again any time.",
        again: true,
      },
      no_show: {
        tone: "border-amber-900/60 bg-amber-950/30 text-amber-200",
        icon: "!",
        title: "Your spot was released",
        body: "The host marked you as not arrived. You can join again.",
        again: true,
      },
      expired: {
        tone: "border-amber-900/60 bg-amber-950/30 text-amber-200",
        icon: "!",
        title: "Your table hold ran out",
        body: "The table was held for 10 minutes and you did not arrive. You can join again.",
        again: true,
      },
    }[visit.status] ?? {
      tone: "border-zinc-700 bg-zinc-900 text-zinc-200",
      icon: "–",
      title: "This visit has ended",
      body: "You can join the waitlist again.",
      again: true,
    };
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8 text-center shadow-xl shadow-black/30">
        <span
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full border text-2xl ${ended.tone}`}
          aria-hidden
        >
          {ended.icon}
        </span>
        <h2 className="mt-5 text-2xl font-semibold text-white">{ended.title}</h2>
        <p className="mt-2 text-zinc-400">{ended.body}</p>
        <p className="mt-6 text-sm text-zinc-500">
          {visit.name} · party of {visit.party_size} · {restaurantName}
        </p>
        {ended.again ? (
          <a
            href={`/join/${visit.restaurant_id}`}
            className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-cyan-500 px-4 py-3.5 text-base font-semibold text-zinc-950 transition hover:bg-cyan-400"
          >
            Join the waitlist again
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-xl shadow-black/30">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm text-zinc-500">{restaurantName}</p>
            <p className="truncate text-xl font-semibold text-white">{visit.name}</p>
            <p className="text-sm text-zinc-400">Party of {visit.party_size}</p>
          </div>
          <span
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
              readyNow
                ? "border-emerald-700/60 bg-emerald-950/50 text-emerald-300"
                : "border-cyan-800/60 bg-cyan-950/40 text-cyan-300"
            }`}
          >
            {readyNow ? "Table ready" : "Waiting"}
          </span>
        </div>

        {q.data.telegram_link && !readyNow ? (
          <div className="mt-5 rounded-xl border border-sky-600/60 bg-sky-950/40 p-4 ring-1 ring-sky-500/20">
            <p className="text-base font-semibold text-white">
              Don&apos;t miss your table
            </p>
            <p className="mt-1 text-sm text-sky-100/90">
              Get a Telegram message the moment {restaurantName} calls you, even
              with your phone locked.
            </p>
            <a
              href={q.data.telegram_link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 text-base font-semibold text-white shadow hover:bg-sky-500"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden>
                <path d="M9.78 15.28 9.6 19.4c.4 0 .57-.17.78-.38l1.87-1.8 3.88 2.84c.71.39 1.22.19 1.41-.66l2.55-11.96c.23-1.06-.38-1.47-1.08-1.21L3.04 12.1c-1.03.4-1.01.97-.18 1.23l3.83 1.19 8.9-5.6c.42-.27.8-.12.49.15" />
              </svg>
              Get Telegram alerts
            </a>
            <p className="mt-3 text-center text-xs text-sky-200/70">
              Takes 5 seconds: tap the button, press Start in Telegram, then come back here.
            </p>
          </div>
        ) : visit.telegram_linked ? (
          <p className="mt-5 rounded-xl border border-emerald-800/60 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-100">
            ✓ Telegram connected. We&apos;ll message you when your table is ready.
          </p>
        ) : null}

        {readyNow && table_ready_expires_at ? (
          <ReadyBanner expiresAt={table_ready_expires_at} />
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-4 text-center">
              <p className="text-xs uppercase tracking-wider text-zinc-500">Position</p>
              <p className="mt-1 text-5xl font-semibold tabular-nums text-cyan-400">
                #{queue_position}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-4 text-center">
              <p className="text-xs uppercase tracking-wider text-zinc-500">Est. wait</p>
              <p className="mt-1 text-5xl font-semibold tabular-nums text-white">
                {eta_minutes}
                <span className="ml-1 text-lg font-medium text-zinc-400">min</span>
              </p>
            </div>
          </div>
        )}
        <p className="mt-3 text-center text-xs text-zinc-500">
          {q.isFetching && !q.isLoading ? "Refreshing…" : "Updates automatically"}
        </p>

        {!readyNow && notifyPermission !== null && notifyPermission !== "unsupported" ? (
          <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
            {notifyPermission === "granted" ? (
              <p className="text-sm text-zinc-400">
                Browser alerts are on. Keep this tab open in the background.
              </p>
            ) : notifyPermission === "denied" ? (
              <p className="text-sm text-zinc-400">
                Browser alerts are blocked for this site. Allow them in your
                browser settings, or use Telegram above.
              </p>
            ) : (
              <>
                <p className="text-sm text-zinc-400">
                  Get a browser alert when your table is ready. It works while
                  this tab is open, even in the background.
                </p>
                <button
                  type="button"
                  className="mt-3 rounded-lg border border-zinc-600 px-3 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-800"
                  onClick={() => {
                    if (typeof Notification === "undefined") return;
                    Notification.requestPermission().then((p) =>
                      setNotifyPermission(p)
                    );
                  }}
                >
                  Allow browser alerts
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => {
          if (window.confirm("Leave the line? Your spot will be released.")) {
            cancelM.mutate();
          }
        }}
        disabled={cancelM.isPending}
        className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3.5 text-base text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
      >
        {cancelM.isPending ? "Leaving…" : "Leave the line"}
      </button>
    </div>
  );
}
