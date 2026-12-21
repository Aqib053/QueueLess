"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { StaffVenueQr } from "@/components/StaffVenueQr";
import { createRestaurant, getMyRestaurants } from "@/services/api";
import {
  clearStaffVenue,
  loadStaffVenue,
  saveStaffVenue,
} from "@/lib/staff-venue-storage";

export function SetupCard() {
  const [name, setName] = useState("Demo Bistro");
  const [location, setLocation] = useState("Downtown");
  const [avg, setAvg] = useState(45);
  const [tables, setTables] = useState(8);
  const [seats, setSeats] = useState(4);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [savedVenueName, setSavedVenueName] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mine = await getMyRestaurants();
        if (cancelled || mine.length === 0) return;
        const preferred = loadStaffVenue();
        const pick = mine.find((r) => r.id === preferred?.id) ?? mine[0];
        setId(pick.id);
        setSavedVenueName(pick.name);
        saveStaffVenue({ id: pick.id, name: pick.name });
      } catch {
        /* not signed in yet or API down — show the create form */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const r = await createRestaurant({
        name,
        location: location || undefined,
        avg_table_time: avg,
        table_count: tables,
        seats_per_table: seats,
      });
      const newId = String(r.id);
      setId(newId);
      setSavedVenueName(r.name);
      saveStaffVenue({ id: newId, name: r.name });
      toast.success("Venue created", { description: "Your QR is below." });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not create restaurant";
      setError(msg);
      toast.error("Could not create venue", { description: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-xl">
      <h2 className="font-display text-xl font-semibold text-white">
        One-minute setup
      </h2>
      <p className="mt-2 text-sm text-zinc-400">Create venue and share the QR.</p>

      {id ? (
        <div className="mt-6 space-y-6 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
          <div className="rounded-lg border border-emerald-900/60 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-100/90">
            <strong className="text-emerald-200">Final QR for this venue.</strong>{" "}
            Print or display at the entrance.
            {savedVenueName ? (
              <span className="mt-1 block text-emerald-100/80">{savedVenueName}</span>
            ) : null}
          </div>

          <div>
            <p className="text-sm font-medium text-zinc-200">Restaurant ID</p>
            <code className="mt-1 block break-all rounded-lg bg-zinc-900 px-3 py-2 text-xs text-zinc-300 ring-1 ring-zinc-800">
              {id}
            </code>
          </div>

          <div className="border-t border-zinc-800 pt-6">
            <StaffVenueQr restaurantId={id} />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link
              className="inline-flex items-center justify-center rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
              href={`/join/${id}`}
            >
              Open guest join (preview)
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-lg border border-zinc-600 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
              href={`/host/${id}`}
            >
              Open staff dashboard
            </Link>
          </div>

          <div className="border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={() => {
                clearStaffVenue();
                setId(null);
                setSavedVenueName(null);
                setError(null);
              }}
              className="inline-flex items-center rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
            >
              Edit restaurant details / New QR
            </button>
          </div>
        </div>
      ) : (
        <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            <span className="text-zinc-400">Restaurant name</span>
            <input
              required
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none ring-cyan-500 focus:ring-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            <span className="text-zinc-400">Location (optional)</span>
            <input
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none ring-cyan-500 focus:ring-2"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-400">Avg. table time (minutes)</span>
            <input
              type="number"
              min={5}
              max={240}
              required
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none ring-cyan-500 focus:ring-2"
              value={avg}
              onChange={(e) => setAvg(Number(e.target.value))}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-400">Table count</span>
            <input
              type="number"
              min={1}
              max={500}
              required
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none ring-cyan-500 focus:ring-2"
              value={tables}
              onChange={(e) => setTables(Number(e.target.value))}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-400">Chairs per table</span>
            <input
              type="number"
              min={1}
              max={20}
              required
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 outline-none ring-cyan-500 focus:ring-2"
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
            />
          </label>
          {error ? (
            <p className="sm:col-span-2 text-sm text-red-400">{error}</p>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-2 inline-flex items-center justify-center rounded-lg bg-cyan-600 px-4 py-2.5 font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
          >
            {loading ? "Creating…" : "Create venue & QR"}
          </button>
        </form>
      )}
    </section>
  );
}
