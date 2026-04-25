"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cancelVisit, getVisitStatus } from "@/services/api";

export function StatusClient({ visitId }: { visitId: string }) {
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["status", visitId],
    queryFn: () => getVisitStatus(visitId),
    refetchInterval: (query) => {
      const s = query.state.data?.visit.status;
      return s === "waiting" ? 4_000 : false;
    },
  });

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
        <p className="text-base text-zinc-300">Party</p>
        <p className="text-xl font-medium text-zinc-100">
          {visit.name} · {visit.party_size}{" "}
          {visit.party_size === 1 ? "guest" : "guests"}
        </p>
        <p className="mt-4 text-base text-zinc-300">Status</p>
        <p className="text-xl capitalize text-zinc-100">
          {prettyStatus}
        </p>
        {q.isFetching && !q.isLoading ? (
          <p className="mt-1 text-sm text-zinc-400">Refreshing…</p>
        ) : (
          <p className="mt-1 text-sm text-zinc-400">
            This page auto-refreshes while you wait.
          </p>
        )}

        {waiting ? (
          <>
            <p className="mt-4 text-base text-zinc-300">Position</p>
            <p className="font-display text-4xl font-semibold text-cyan-700">
              #{queue_position}
            </p>
            <p className="mt-2 text-base text-zinc-300">Estimated wait</p>
            <p className="text-2xl font-medium text-zinc-100">
              ~{eta_minutes} min
            </p>
            {table_ready_expires_at ? (
              <p className="mt-4 rounded-lg border border-cyan-900/60 bg-cyan-950/30 px-3 py-2.5 text-base text-cyan-100">
                Your table is ready. Please arrive by{" "}
                <strong className="text-cyan-200">
                  {new Date(table_ready_expires_at).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </strong>
              </p>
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
