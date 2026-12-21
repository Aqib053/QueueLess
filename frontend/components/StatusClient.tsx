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
    <div className="mt-4 animate-pulse rounded-xl border border-emerald-500/60 bg-emerald-950/40 px-4 py-4 text-center shadow-[0_0_40px_rgba(16,185,129,0.25)]">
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
  const prettyStatus =
    visit.status === "waiting"
      ? readyNow
        ? "table ready"
        : "waiting"
      : visit.status === "seated"
        ? "seated"
        : visit.status === "cancelled"
          ? "cancelled"
          : visit.status === "no_show"
            ? "no show"
            : visit.status === "expired"
              ? "expired"
              : visit.status.replace("_", " ");
  const timeline = [
    { key: "joined", label: "Joined queue", done: true },
    {
      key: "waiting",
      label: readyNow ? "Table ready" : "Waiting",
      done: waiting || readyNow || visit.status === "seated",
      active: waiting,
    },
    {
      key: "seated",
      label: "Seated",
      done: visit.status === "seated",
      active: visit.status === "seated",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="card-surface bg-zinc-900/80 p-6 text-zinc-100 shadow-lg shadow-black/25">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm text-zinc-500">
              {q.data.restaurant_name ?? "Waitlist"}
            </p>
            <p className="truncate text-xl font-semibold text-white">
              {visit.name}
            </p>
            <p className="text-sm text-zinc-400">
              Party of {visit.party_size}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium capitalize ${
              readyNow
                ? "border-emerald-700/60 bg-emerald-950/50 text-emerald-300"
                : waiting
                  ? "border-cyan-800/60 bg-cyan-950/40 text-cyan-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300"
            }`}
          >
            {prettyStatus}
          </span>
        </div>

        {waiting ? (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-4 text-center">
              <p className="text-xs uppercase tracking-wider text-zinc-500">
                Position
              </p>
              <p className="mt-1 text-5xl font-semibold tabular-nums text-cyan-400">
                {readyNow ? "Now" : `#${queue_position}`}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-4 text-center">
              <p className="text-xs uppercase tracking-wider text-zinc-500">
                Est. wait
              </p>
              <p className="mt-1 text-5xl font-semibold tabular-nums text-white">
                {readyNow ? "0" : eta_minutes}
                <span className="ml-1 text-lg font-medium text-zinc-400">min</span>
              </p>
            </div>
          </div>
        ) : null}
        <p className="mt-3 text-center text-xs text-zinc-500">
          {q.isFetching && !q.isLoading ? "Refreshing…" : "Updates automatically"}
        </p>

        {waiting && q.data.telegram_link ? (
          <div className="mt-4 rounded-lg border border-sky-800/70 bg-sky-950/30 px-3 py-3">
            <p className="text-sm text-sky-100">
              Get a Telegram message when your table at{" "}
              {q.data.restaurant_name ?? "the restaurant"} is ready, even with
              your phone locked.
            </p>
            <a
              href={q.data.telegram_link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-base font-semibold text-white shadow hover:bg-sky-500"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden>
                <path d="M9.78 15.28 9.6 19.4c.4 0 .57-.17.78-.38l1.87-1.8 3.88 2.84c.71.39 1.22.19 1.41-.66l2.55-11.96c.23-1.06-.38-1.47-1.08-1.21L3.04 12.1c-1.03.4-1.01.97-.18 1.23l3.83 1.19 8.9-5.6c.42-.27.8-.12.49.15" />
              </svg>
              Get Telegram alerts
            </a>
          </div>
        ) : null}
        {waiting && visit.telegram_linked ? (
          <p className="mt-4 rounded-lg border border-sky-800/70 bg-sky-950/30 px-3 py-2.5 text-sm text-sky-100">
            ✓ Telegram connected — we&apos;ll message you when your table is
            ready.
          </p>
        ) : null}

        {waiting &&
        !readyNow &&
        notifyPermission !== null &&
        notifyPermission !== "unsupported" ? (
          <div className="mt-4 rounded-lg border border-zinc-700 bg-zinc-950/60 px-3 py-3">
            {notifyPermission === "granted" ? (
              <p className="text-sm text-zinc-300">
                You&apos;ll get a{" "}
                <strong className="text-zinc-200">browser alert</strong> when your
                table is ready (keep this tab open or in the background). For a
                message on your lock screen, link Telegram above.
              </p>
            ) : notifyPermission === "denied" ? (
              <p className="text-sm text-zinc-400">
                Notifications are blocked for this site. Turn them on in your
                browser settings if you want an alert here, or use Telegram above.
              </p>
            ) : (
              <>
                <p className="text-sm text-zinc-300">
                  Get an alert when your table is ready (even if you switch apps
                  — not if the browser is fully closed).
                </p>
                <button
                  type="button"
                  className="mt-2 rounded-lg bg-cyan-700 px-3 py-2 text-sm font-medium text-white hover:bg-cyan-600"
                  onClick={() => {
                    if (typeof Notification === "undefined") return;
                    Notification.requestPermission().then((p) =>
                      setNotifyPermission(p)
                    );
                  }}
                >
                  Allow table-ready alerts
                </button>
              </>
            )}
          </div>
        ) : null}

        {waiting ? (
          <>
            {table_ready_expires_at ? (
              <ReadyBanner expiresAt={table_ready_expires_at} />
            ) : null}
          </>
        ) : null}

        {!waiting && visit.status === "seated" ? (
          <p className="mt-4 rounded-lg border border-emerald-900/50 bg-emerald-950/30 px-3 py-2.5 text-base text-emerald-200">
            Enjoy your meal. You are marked as seated.
          </p>
        ) : null}
        {!waiting && visit.status === "cancelled" ? (
          <p className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2.5 text-base text-zinc-300">
            You left the line. If plans changed, ask staff to re-add you.
          </p>
        ) : null}
        {!waiting && (visit.status === "no_show" || visit.status === "expired") ? (
          <p className="mt-4 rounded-lg border border-cyan-900/60 bg-cyan-950/30 px-3 py-2.5 text-base text-cyan-200">
            This waitlist entry is no longer active. Please speak to staff to
            join again.
          </p>
        ) : null}
        <div className="mt-5 border-t border-zinc-800 pt-4">
          <p className="text-sm font-medium uppercase tracking-wide text-zinc-400">
            Progress
          </p>
          <ol className="mt-3 space-y-2">
            {timeline.map((step) => (
              <li key={step.key} className="flex items-center gap-2 text-base">
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-sm ${
                    step.done
                      ? "bg-emerald-950/50 text-emerald-300"
                      : "bg-zinc-800 text-zinc-500"
                  }`}
                  aria-hidden
                >
                  {step.done ? "✓" : "•"}
                </span>
                <span
                  className={
                    step.active ? "font-medium text-zinc-100" : "text-zinc-400"
                  }
                >
                  {step.label}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {waiting ? (
        <button
          type="button"
          onClick={() => cancelM.mutate()}
          disabled={cancelM.isPending}
          className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-base text-zinc-100 shadow-sm hover:bg-zinc-800 disabled:opacity-50"
        >
          {cancelM.isPending ? "Cancelling…" : "Leave the line"}
        </button>
      ) : null}
    </div>
  );
}
