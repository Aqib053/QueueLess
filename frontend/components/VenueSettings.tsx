"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { type Restaurant, updateRestaurant } from "@/services/api";

export function VenueSettings({
  restaurant,
  open,
  onClose,
  onSaved,
}: {
  restaurant: Restaurant | null;
  open: boolean;
  onClose: () => void;
  onSaved: (r: Restaurant) => void;
}) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [avg, setAvg] = useState(45);
  const [tables, setTables] = useState(10);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && restaurant) {
      setName(restaurant.name);
      setLocation(restaurant.location ?? "");
      setAvg(restaurant.avg_table_time);
      setTables(restaurant.table_count);
    }
  }, [open, restaurant]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !restaurant) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!restaurant) return;
    setSaving(true);
    try {
      const r = await updateRestaurant(restaurant.id, {
        name: name.trim(),
        location: location.trim(),
        avg_table_time: avg,
        table_count: tables,
      });
      onSaved(r);
      toast.success("Settings saved");
      onClose();
    } catch (err) {
      toast.error("Could not save", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setSaving(false);
    }
  }

  const field =
    "rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-3 text-base text-zinc-100 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Venue settings"
    >
      <form
        onSubmit={save}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-zinc-800 bg-zinc-900 p-6 pb-8 shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">Venue settings</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Changes apply to new wait estimates right away.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-xl text-zinc-400 hover:bg-zinc-800"
          >
            ×
          </button>
        </div>

        <div className="mt-6 grid gap-4">
          <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
            Venue name
            <input required value={name} onChange={(e) => setName(e.target.value)} className={field} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
            Location (optional)
            <input value={location} onChange={(e) => setLocation(e.target.value)} className={field} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
            Number of tables
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={500}
              required
              value={tables}
              onChange={(e) => setTables(Number(e.target.value))}
              className={field}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
            Average table time (minutes)
            <input
              type="number"
              inputMode="numeric"
              min={5}
              max={240}
              required
              value={avg}
              onChange={(e) => setAvg(Number(e.target.value))}
              className={field}
            />
            <span className="text-xs text-zinc-500">
              Wait estimate = people ahead × this time ÷ table count.
            </span>
          </label>
        </div>

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-700 px-4 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
