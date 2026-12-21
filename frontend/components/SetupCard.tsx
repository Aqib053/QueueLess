"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ServiceSetupChecklist } from "@/components/ServiceSetupChecklist";
import { StaffVenueQr } from "@/components/StaffVenueQr";
import { customerJoinAbsoluteUrl } from "@/lib/customer-url";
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [savedVenueName, setSavedVenueName] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error("Could not copy");
    }
  }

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
      } finally {
        if (!cancelled) setLoaded(true);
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

  const field =
    "h-12 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 text-base text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30";
  const btnPrimary =
    "inline-flex min-h-[48px] items-center justify-center rounded-lg bg-cyan-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-400";
  const btnGhost =
    "inline-flex min-h-[48px] items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 px-5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800";

  if (!loaded) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-10 w-72 animate-pulse rounded-lg bg-zinc-900" />
        <div className="h-64 animate-pulse rounded-2xl bg-zinc-900/60" />
      </div>
    );
  }

  if (id) {
    const joinUrl = customerJoinAbsoluteUrl(id, null);
    return (
      <div>
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-900/60 bg-emerald-950/40 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Venue ready
            </span>
            <h1 className="mt-3 truncate text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {savedVenueName ?? "Your venue"}
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Print the QR at the entrance, then run the line from the dashboard.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={`/join/${id}`} className={btnGhost}>
              Preview guest screen
            </Link>
            <Link href={`/host/${id}`} className={btnPrimary}>
              Open dashboard →
            </Link>
          </div>
        </header>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Guest check-in QR</h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Guests scan, enter their name, and join the line.
                </p>
              </div>
              <button
                type="button"
                onClick={() => copy(joinUrl, "Guest link")}
                className="min-h-[44px] rounded-lg border border-zinc-700 px-4 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
              >
                Copy guest link
              </button>
            </div>
            <div className="mt-6 border-t border-zinc-800 pt-6">
              <StaffVenueQr restaurantId={id} />
            </div>
          </section>

          <aside className="space-y-6 lg:sticky lg:top-24">
            <ServiceSetupChecklist />

            <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 sm:p-6">
              <h2 className="text-base font-semibold text-white">Venue ID</h2>
              <div className="mt-3 flex items-stretch gap-2">
                <code className="min-w-0 flex-1 truncate rounded-lg bg-zinc-950 px-3 py-3 text-xs text-zinc-300 ring-1 ring-zinc-800">
                  {id}
                </code>
                <button
                  type="button"
                  onClick={() => copy(id, "Venue ID")}
                  className="min-h-[44px] shrink-0 rounded-lg border border-zinc-700 px-3.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  Copy
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm("Switch to creating a different venue? Your current venue stays saved.")) return;
                  clearStaffVenue();
                  setId(null);
                  setSavedVenueName(null);
                  setError(null);
                }}
                className="mt-5 text-sm text-zinc-400 underline-offset-4 hover:text-zinc-200 hover:underline"
              >
                Create a different venue
              </button>
            </section>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div>
        <p className="text-sm font-medium text-cyan-300">Staff setup</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Set up your venue
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-zinc-400">
          Two details drive every wait estimate. You can change them later in Settings.
        </p>

        <form
          onSubmit={onSubmit}
          className="mt-8 grid gap-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 sm:grid-cols-2 sm:p-8"
        >
          <label className="flex flex-col gap-2 text-sm font-medium text-zinc-300 sm:col-span-2">
            Venue name
            <input required className={field} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-zinc-300 sm:col-span-2">
            <span>
              Location <span className="font-normal text-zinc-500">(optional)</span>
            </span>
            <input className={field} value={location} onChange={(e) => setLocation(e.target.value)} />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-zinc-300">
            Number of tables
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={500}
              required
              className={field}
              value={tables}
              onChange={(e) => setTables(Number(e.target.value))}
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-zinc-300">
            Average table time (min)
            <input
              type="number"
              inputMode="numeric"
              min={5}
              max={240}
              required
              className={field}
              value={avg}
              onChange={(e) => setAvg(Number(e.target.value))}
            />
          </label>
          {error ? <p className="text-sm text-red-400 sm:col-span-2">{error}</p> : null}
          <button type="submit" disabled={loading} className={`${btnPrimary} disabled:opacity-50 sm:col-span-2`}>
            {loading ? "Creating…" : "Create venue and QR"}
          </button>
        </form>
      </div>

      <aside className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-6 lg:mt-[84px]">
        <h2 className="text-base font-semibold text-white">What happens next</h2>
        <ol className="mt-5 space-y-5">
          {[
            ["Get your QR", "We create a check-in QR for your entrance."],
            ["Guests join", "They scan, enter a name, and see their place in line."],
            ["You run the line", "Call tables, seat parties, and Telegram alerts go out."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cyan-900/60 bg-cyan-950/30 text-sm font-semibold text-cyan-300">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-zinc-100">{t}</p>
                <p className="mt-0.5 text-sm text-zinc-400">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
