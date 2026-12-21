"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { type DiningTable, getTables, setTableStatus } from "@/services/api";

const FloorPlan3D = dynamic(() => import("@/components/FloorPlan3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-zinc-500">
      Loading floor…
    </div>
  ),
});

export function FloorPlan({ restaurantId }: { restaurantId: string }) {
  const qc = useQueryClient();
  const key = ["tables", restaurantId] as const;
  const q = useQuery({
    queryKey: key,
    queryFn: () => getTables(restaurantId),
    refetchInterval: 5_000,
  });
  const toggle = useMutation({
    mutationFn: (t: DiningTable) =>
      setTableStatus(t.id, t.status === "free" ? "occupied" : "free"),
    onMutate: async (t) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<DiningTable[]>(key);
      qc.setQueryData<DiningTable[]>(key, (old) =>
        (old ?? []).map((x) =>
          x.id === t.id ? { ...x, status: t.status === "free" ? "occupied" : "free" } : x
        )
      );
      return { prev };
    },
    onError: (err, _t, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
      toast.error("Could not update table", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });

  const tables = q.data ?? [];
  const free = tables.filter((t) => t.status === "free").length;
  const seatsFree = tables.filter((t) => t.status === "free").reduce((a, t) => a + t.seats, 0);

  return (
    <section className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/60 shadow-lg shadow-black/20">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 px-6 py-4">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
            Floor
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Seating a party fills the smallest free table that fits. Click a table to free it or mark it taken.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Free {free}/{tables.length} · {seatsFree} seats
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Occupied {tables.length - free}
          </span>
        </div>
      </div>
      <div className="h-[420px] bg-zinc-950">
        {q.isError ? (
          <p className="p-6 text-sm text-red-400">Could not load tables</p>
        ) : tables.length ? (
          <FloorPlan3D tables={tables} onToggle={(t) => toggle.mutate(t)} />
        ) : (
          <p className="p-6 text-sm text-zinc-500">Loading…</p>
        )}
      </div>
    </section>
  );
}
