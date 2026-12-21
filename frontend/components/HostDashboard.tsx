"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/nextjs";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { FloorPlan } from "@/components/FloorPlan";
import { StaffVenueQr } from "@/components/StaffVenueQr";
import {
  addWalkIn,
  getAuditLogs,
  getQueue,
  getHostMetrics,
  getRestaurant,
  markNoShow,
  notifyTableReady,
  type QueueEntry,
  seatVisit,
} from "@/services/api";

type RowAction = "notify" | "seat" | "no-show";
type QueueFilter = "all" | "ready_soon" | "large_party";

export function HostDashboard({ restaurantId }: { restaurantId: string }) {
  const qc = useQueryClient();
  const { user } = useUser();
  const actorId = user?.id || undefined;
  const [restaurantName, setRestaurantName] = useState<string | null>(null);
  const [wName, setWName] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wParty, setWParty] = useState(2);
  const [acting, setActing] = useState<{
    visitId: string;
    action: RowAction;
  } | null>(null);
  const noShowTimers = useRef<Map<string, number>>(new Map());
  const noShowPendingRows = useRef<Map<string, QueueEntry>>(new Map());
  const [queuedNoShows, setQueuedNoShows] = useState<Set<string>>(new Set());
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("all");
  const [queueSearch, setQueueSearch] = useState("");
  const prevQueueLen = useRef<number | null>(null);
  const queueKey = ["queue", restaurantId] as const;
  const metricsKey = ["host-metrics", restaurantId] as const;
  const auditKey = ["host-audit", restaurantId] as const;

  const queueQ = useQuery({
    queryKey: queueKey,
    queryFn: () => getQueue(restaurantId),
    refetchInterval: 2_500,
    refetchIntervalInBackground: true,
  });
  const metricsQ = useQuery({
    queryKey: metricsKey,
    queryFn: () => getHostMetrics(restaurantId),
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });
  const auditQ = useQuery({
    queryKey: auditKey,
    queryFn: () => getAuditLogs(restaurantId),
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });

  const waiting = queueQ.data?.length ?? 0;

  const partyTotal =
    queueQ.data?.reduce((acc, r) => acc + r.visit.party_size, 0) ?? 0;
  const normalizedSearch = queueSearch.trim().toLowerCase();
  const normalizedSearchDigits = normalizedSearch.replace(/\D/g, "");

  useEffect(() => {
    const n = queueQ.data?.length ?? 0;
    if (prevQueueLen.current !== null && n > prevQueueLen.current) {
      const added = n - prevQueueLen.current;
      toast.success("New guest in queue", {
        description:
          added === 1
            ? "Someone joined from QR or walk-in."
            : `${added} new parties — ${n} waiting.`,
      });
      if (
        typeof window !== "undefined" &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        new Notification("QueueLess — waitlist", {
          body:
            added === 1
              ? "A new guest joined the queue."
              : `${added} new guests joined (${n} waiting).`,
        });
      }
    }
    prevQueueLen.current = n;
  }, [queueQ.data]);

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const r = await getRestaurant(restaurantId);
        if (!c) setRestaurantName(r.name);
      } catch {
        if (!c) setRestaurantName(null);
      }
    })();
    return () => {
      c = true;
    };
  }, [restaurantId]);

  useEffect(() => {
    return () => {
      noShowTimers.current.forEach((timer) => window.clearTimeout(timer));
      noShowTimers.current.clear();
      noShowPendingRows.current.clear();
    };
  }, []);

  const invalidate = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queueKey }),
      qc.invalidateQueries({ queryKey: metricsKey }),
      qc.invalidateQueries({ queryKey: auditKey }),
    ]);

  function downloadTodayCsv() {
    const now = new Date();
    const metrics = metricsQ.data;
    const csvRows = [
      ["metric", "value"],
      ["generated_at", now.toISOString()],
      ["restaurant_id", restaurantId],
      ["restaurant_name", restaurantName ?? ""],
      ["waiting_parties_now", String(waiting)],
      ["covers_waiting_now", String(partyTotal)],
      ["joined_today", String(metrics?.joined_today ?? 0)],
      ["handled_today", String(metrics?.handled_today ?? 0)],
      ["seated_today", String(metrics?.seated_today ?? 0)],
      ["dropped_today", String(metrics?.dropped_today ?? 0)],
      ["", ""],
      ["queue_position", "name", "party_size", "eta_minutes", "phone"],
      ...(queueQ.data ?? []).map((r) => [
        String(r.queue_position),
        r.visit.name,
        String(r.visit.party_size),
        String(r.eta_minutes),
        r.visit.phone ?? "",
      ]),
    ];
    const csv = csvRows
      .map((row) =>
        row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `queueless-${restaurantId}-today.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const walkInM = useMutation({
    mutationFn: () =>
      addWalkIn({
        restaurant_id: restaurantId,
        name: wName,
        phone: wPhone.trim() || undefined,
        party_size: wParty,
      }, actorId),
    onSuccess: () => {
      const addedName = wName;
      setWName("");
      setWPhone("");
      setWParty(2);
      invalidate();
      toast.success("Walk-in added");
      void qc.invalidateQueries({ queryKey: auditKey });
    },
    onError: (err) => {
      toast.error("Could not add walk-in", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    },
  });

  const demoGuestsM = useMutation({
    mutationFn: async () => {
      const guests = [
        { name: "Priya Sharma", party_size: 2 },
        { name: "Rahul Verma", party_size: 4 },
        { name: "Ananya Iyer", party_size: 3 },
      ];
      for (const g of guests) {
        await addWalkIn({ restaurant_id: restaurantId, ...g }, actorId);
      }
    },
    onSuccess: () => {
      invalidate();
      toast.success("Added 3 demo guests");
    },
    onError: (err) => {
      toast.error("Could not add demo guests", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    },
  });

  const notifyM = useMutation({
    mutationFn: ({ id }: { id: string; guest: string }) =>
      notifyTableReady(id, actorId),
    onMutate: ({ id }) => {
      setActing({ visitId: id, action: "notify" });
    },
    onSuccess: (_data, vars) => {
      invalidate();
      toast.success("Table ready", {
        description:
          "Guests who linked Telegram get an instant message.",
      });
      void qc.invalidateQueries({ queryKey: auditKey });
    },
    onError: (err) => {
      toast.error("Action failed", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    },
    onSettled: () => {
      setActing(null);
    },
  });

  const seatM = useMutation({
    mutationFn: ({ id }: { id: string; guest: string }) => seatVisit(id, actorId),
    onMutate: async ({ id }) => {
      setActing({ visitId: id, action: "seat" });
      await qc.cancelQueries({ queryKey: queueKey });
      const previous = qc.getQueryData<QueueEntry[]>(queueKey) ?? [];
      qc.setQueryData<QueueEntry[]>(
        queueKey,
        previous.filter((row) => row.visit.id !== id)
      );
      return { previous };
    },
    onSuccess: (_data, vars) => {
      toast.success("Marked seated");
      void qc.invalidateQueries({ queryKey: auditKey });
    },
    onError: (err, _id, ctx) => {
      if (ctx?.previous) qc.setQueryData(queueKey, ctx.previous);
      toast.error("Could not seat", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    },
    onSettled: () => {
      setActing(null);
      invalidate();
    },
  });

  const noShowM = useMutation({
    mutationFn: ({ id }: { id: string; guest: string }) =>
      markNoShow(id, actorId),
    onSuccess: (_data, vars) => {
      toast.success("Marked no-show");
      void qc.invalidateQueries({ queryKey: auditKey });
    },
    onError: (err, vars) => {
      const id = vars.id;
      const pending = noShowPendingRows.current.get(id);
      if (pending) {
        const current = qc.getQueryData<QueueEntry[]>(queueKey) ?? [];
        qc.setQueryData<QueueEntry[]>(
          queueKey,
          [...current, pending].sort((a, b) => a.queue_position - b.queue_position)
        );
      }
      toast.error("Could not update", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    },
    onSettled: (_data, _err, vars) => {
      const id = vars.id;
      noShowPendingRows.current.delete(id);
      noShowTimers.current.delete(id);
      setQueuedNoShows((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setActing(null);
      invalidate();
    },
  });

  function undoQueuedNoShow(visitId: string) {
    const timer = noShowTimers.current.get(visitId);
    if (timer) window.clearTimeout(timer);
    noShowTimers.current.delete(visitId);
    const row = noShowPendingRows.current.get(visitId);
    if (row) {
      const current = qc.getQueryData<QueueEntry[]>(queueKey) ?? [];
      qc.setQueryData<QueueEntry[]>(
        queueKey,
        [...current, row].sort((a, b) => a.queue_position - b.queue_position)
      );
      noShowPendingRows.current.delete(visitId);
    }
    setQueuedNoShows((prev) => {
      const next = new Set(prev);
      next.delete(visitId);
      return next;
    });
    setActing(null);
    toast.success("No-show undone");
  }

  function scheduleNoShow(row: QueueEntry) {
    const visitId = row.visit.id;
    if (queuedNoShows.has(visitId)) return;
    noShowPendingRows.current.set(visitId, row);
    const current = qc.getQueryData<QueueEntry[]>(queueKey) ?? [];
    qc.setQueryData<QueueEntry[]>(
      queueKey,
      current.filter((entry) => entry.visit.id !== visitId)
    );
    setQueuedNoShows((prev) => new Set(prev).add(visitId));
    setActing({ visitId, action: "no-show" });

    const timer = window.setTimeout(() => {
      noShowM.mutate({ id: visitId, guest: row.visit.name });
    }, 5000);
    noShowTimers.current.set(visitId, timer);

    toast("No-show queued for 5 seconds", {
      description: `${row.visit.name} will be removed unless you undo.`,
      action: {
        label: "Undo",
        onClick: () => undoQueuedNoShow(visitId),
      },
    });
  }

  function requestDesktopAlerts() {
    if (typeof Notification === "undefined") {
      toast.message("Notifications not supported in this browser");
      return;
    }
    Notification.requestPermission().then((p) => {
      if (p === "granted") {
        toast.success("Desktop alerts enabled");
      } else {
        toast.message("Alerts not enabled — you’ll still see in-app toasts.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6 shadow-lg shadow-black/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Venue
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">
              {restaurantName ?? "Restaurant"}
            </h2>
            <p className="mt-1 truncate font-mono text-xs text-zinc-500">
              {restaurantId}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {queueQ.isFetching && !queueQ.isLoading ? (
              <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs text-zinc-400">
                Syncing…
              </span>
            ) : null}
            <button
              type="button"
              onClick={requestDesktopAlerts}
              className="rounded-lg border border-zinc-600 bg-zinc-950/50 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800/50"
            >
              Desktop alerts
            </button>
            <button
              type="button"
              onClick={downloadTodayCsv}
              className="rounded-lg border border-zinc-600 bg-zinc-950/50 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800/50"
            >
              Export today CSV
            </button>
          </div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-zinc-500">
          Queue refreshes every ~2.5s. Use{" "}
          <strong className="text-zinc-400">Table ready</strong> to ping the guest on Telegram
          (when the guest has linked Telegram).{" "}
          <strong className="text-zinc-400">Seat</strong> when they sit;{" "}
          <strong className="text-zinc-400">No-show</strong> if they do not arrive.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-3">
            <p className="text-xs font-medium text-zinc-500">Waiting parties</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-white">
              {queueQ.isLoading ? "—" : waiting}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-3">
            <p className="text-xs font-medium text-zinc-500">Guests (covers)</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-white">
              {queueQ.isLoading ? "—" : partyTotal}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-3">
            <p className="text-xs font-medium text-zinc-500">Handled today</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-white">
              {metricsQ.isLoading ? "—" : (metricsQ.data?.handled_today ?? 0)}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {metricsQ.isLoading
                ? "Calculating..."
                : `${metricsQ.data?.seated_today ?? 0} seated · ${metricsQ.data?.dropped_today ?? 0} dropped`}
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-cyan-900/40 bg-cyan-950/20 px-4 py-3 sm:col-span-1">
            <p className="text-xs font-medium text-cyan-200/80">Status</p>
            <p className="mt-1 text-sm text-cyan-100/90">
              {queueQ.isError
                ? "Could not load queue"
                : waiting === 0
                  ? "Floor clear — no wait"
                  : `${waiting} part${waiting === 1 ? "y" : "ies"} in line`}
            </p>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <FloorPlan restaurantId={restaurantId} />
      <section className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/60 shadow-lg shadow-black/20">
        <div className="border-b border-zinc-800/80 px-6 py-4">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-zinc-400">
            Live queue
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            New check-ins from QR appear automatically
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="search"
              value={queueSearch}
              onChange={(e) => setQueueSearch(e.target.value)}
              placeholder="Search guest name or phone"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-cyan-500/80 focus:ring-2"
            />
            {queueSearch ? (
              <button
                type="button"
                onClick={() => setQueueSearch("")}
                className="shrink-0 rounded-lg border border-zinc-600 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                Clear
              </button>
            ) : null}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setQueueFilter("all")}
              className={`rounded-full px-3 py-1 text-xs ${
                queueFilter === "all"
                  ? "bg-cyan-600 text-white"
                  : "bg-zinc-800 text-zinc-300"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter("ready_soon")}
              className={`rounded-full px-3 py-1 text-xs ${
                queueFilter === "ready_soon"
                  ? "bg-cyan-600 text-white"
                  : "bg-zinc-800 text-zinc-300"
              }`}
            >
              Ready soon
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter("large_party")}
              className={`rounded-full px-3 py-1 text-xs ${
                queueFilter === "large_party"
                  ? "bg-cyan-600 text-white"
                  : "bg-zinc-800 text-zinc-300"
              }`}
            >
              Large party (4+)
            </button>
          </div>
        </div>
        {queueQ.isLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-xl bg-zinc-800/40"
              />
            ))}
          </div>
        ) : queueQ.isError ? (
          <p className="p-6 text-sm text-red-400">
            {queueQ.error instanceof Error
              ? queueQ.error.message
              : "Could not load queue"}
          </p>
        ) : !queueQ.data?.length ? (
          <p className="p-8 text-center text-sm text-zinc-500">
            No one is waiting right now.
          </p>
        ) : (
          (() => {
            const filteredRows = queueQ.data
              .filter((row) => {
                if (queueFilter === "all") return true;
                if (queueFilter === "ready_soon") return row.eta_minutes <= 10;
                return row.visit.party_size >= 4;
              })
              .filter((row) => {
                if (!normalizedSearch) return true;
                const nameMatch = row.visit.name
                  .toLowerCase()
                  .includes(normalizedSearch);
                const phoneDigits = (row.visit.phone ?? "").replace(/\D/g, "");
                const phoneMatch =
                  normalizedSearchDigits.length > 0 &&
                  phoneDigits.includes(normalizedSearchDigits);
                return nameMatch || phoneMatch;
              });

            return (
              <>
                <p className="px-6 py-2 text-xs text-zinc-500">
                  Showing {filteredRows.length} of {queueQ.data.length} parties
                </p>
                {!filteredRows.length ? (
                  <p className="p-8 text-center text-sm text-zinc-500">
                    No guests match your filters.
                  </p>
                ) : (
                  <ul className="divide-y divide-zinc-800/80">
                    {filteredRows.map((row) => (
              <li
                key={row.visit.id}
                className={`px-4 py-4 sm:px-6 ${
                  row.queue_position === 1
                    ? "bg-cyan-950/15"
                    : "bg-transparent"
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-lg font-semibold tabular-nums ${
                        row.queue_position === 1
                          ? "bg-cyan-600 text-white"
                          : "bg-zinc-800 text-zinc-200"
                      }`}
                      aria-hidden
                    >
                      {row.queue_position}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-100">
                        {row.visit.name}
                      </p>
                      <p className="mt-1 text-sm text-zinc-500">
                        Party of {row.visit.party_size} · ~{row.eta_minutes}{" "}
                        min ETA
                        {row.visit.phone ? ` · ${row.visit.phone}` : ""}
                        {row.visit.telegram_linked ? (
                          <span className="ml-2 rounded-full border border-sky-700/60 bg-sky-950/50 px-2 py-0.5 text-xs text-sky-300">
                            Telegram ✓
                          </span>
                        ) : (
                          <span className="ml-2 text-xs text-zinc-600">
                            no Telegram
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    {acting?.visitId === row.visit.id ? (
                      <span className="rounded-lg border border-zinc-700 bg-zinc-950/40 px-3 py-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
                        {acting.action === "notify"
                          ? "Notifying..."
                          : acting.action === "seat"
                            ? "Seating..."
                            : queuedNoShows.has(row.visit.id)
                              ? "Undo window..."
                              : "Updating..."}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      className="rounded-lg border border-zinc-600 bg-zinc-950/40 px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
                      onClick={() =>
                        notifyM.mutate({ id: row.visit.id, guest: row.visit.name })
                      }
                      disabled={Boolean(acting)}
                    >
                      Table ready
                    </button>
                    <button
                      type="button"
                      className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500"
                      onClick={() =>
                        seatM.mutate({ id: row.visit.id, guest: row.visit.name })
                      }
                      disabled={Boolean(acting)}
                    >
                      Seat
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border border-rose-900/50 bg-rose-950/30 px-3 py-2 text-sm font-medium text-rose-200/90 hover:bg-rose-950/50"
                      onClick={() => {
                        if (
                          typeof window !== "undefined" &&
                          !window.confirm(
                            `Mark ${row.visit.name} as no-show? This removes them from the active queue.`
                          )
                        ) {
                          return;
                        }
                        scheduleNoShow(row);
                      }}
                      disabled={Boolean(acting)}
                    >
                      No-show
                    </button>
                  </div>
                </div>
              </li>
                    ))}
                  </ul>
                )}
              </>
            );
          })()
        )}
      </section>
        </div>
        <div className="space-y-6">
      <section className="rounded-2xl border border-cyan-900/40 bg-zinc-900/70 p-6 shadow-lg shadow-black/20">
        <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-cyan-200/90">
          Add walk-in
        </h3>
        <p className="mt-1 text-xs text-zinc-400">
          Quick add for guests who arrive directly at the desk.
        </p>
        <form
          className="mt-4 grid gap-4 sm:grid-cols-12"
          onSubmit={(e) => {
            e.preventDefault();
            walkInM.mutate();
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-4">
            <span className="text-zinc-500">Name</span>
            <input
              required
              placeholder="Guest name"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none ring-cyan-500/80 focus:ring-2"
              value={wName}
              onChange={(e) => setWName(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-4">
            <span className="text-zinc-500">Phone (optional)</span>
            <input
              type="tel"
              placeholder="+1…"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none ring-cyan-500/80 focus:ring-2"
              value={wPhone}
              onChange={(e) => setWPhone(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
            <span className="text-zinc-500">Party</span>
            <input
              type="number"
              min={1}
              max={50}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none ring-cyan-500/80 focus:ring-2"
              value={wParty}
              onChange={(e) => setWParty(Number(e.target.value))}
            />
          </label>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={walkInM.isPending}
              className="w-full rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-cyan-900/30 hover:bg-cyan-500 disabled:opacity-50"
            >
              {walkInM.isPending ? "Adding…" : "Add to queue"}
            </button>
          </div>
        </form>
        <button
          type="button"
          onClick={() => demoGuestsM.mutate()}
          disabled={demoGuestsM.isPending}
          className="mt-4 rounded-lg border border-dashed border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-400 hover:border-cyan-600 hover:text-cyan-300 disabled:opacity-50"
        >
          {demoGuestsM.isPending ? "Adding…" : "＋ Fill with 3 demo guests"}
        </button>
      </section>

      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6 shadow-lg shadow-black/20">
        <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Guest QR
        </h3>
        <div className="mt-4 border-t border-zinc-800/80 pt-6">
          <StaffVenueQr restaurantId={restaurantId} />
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6 shadow-lg shadow-black/20">
        <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Server audit log
        </h3>
        <p className="mt-1 text-xs text-zinc-500">
          Last 50 staff actions.
        </p>
        <div className="mt-4">
          {auditQ.isLoading ? (
            <p className="text-sm text-zinc-500">Loading logs…</p>
          ) : auditQ.isError ? (
            <p className="text-sm text-red-400">
              {auditQ.error instanceof Error
                ? auditQ.error.message
                : "Could not load audit logs"}
            </p>
          ) : !auditQ.data?.length ? (
            <p className="text-sm text-zinc-500">No actions logged yet.</p>
          ) : (
            <ul className="space-y-2">
              {auditQ.data.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-sm text-zinc-300"
                >
                  <span className="font-medium text-zinc-100">
                    {entry.action.replaceAll("_", " ")}
                  </span>{" "}
                  · {entry.guest_name} ·{" "}
                  {new Date(entry.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {entry.actor ? ` · ${entry.actor}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
        </div>
      </div>
    </div>
  );
}
