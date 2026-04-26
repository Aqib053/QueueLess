"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getRestaurant, joinQueue } from "@/services/api";

const DEFAULT_JOIN_LOCK_MINUTES = 120;
const joinLockMinutes =
  Number(process.env.NEXT_PUBLIC_JOIN_FORM_LOCK_MINUTES) ||
  DEFAULT_JOIN_LOCK_MINUTES;
const JOIN_LOCK_MS = joinLockMinutes * 60 * 1000;

type JoinGuard = {
  visitId: string;
  lockedUntilMs: number;
};

export function JoinForm({ restaurantId }: { restaurantId: string }) {
  const router = useRouter();
  const joinGuardKey = `queueless_guest_join_guard_v1:${restaurantId}`;
  const [restaurantName, setRestaurantName] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinGuard, setJoinGuard] = useState<JoinGuard | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await getRestaurant(restaurantId);
        if (!cancelled) setRestaurantName(r.name);
      } catch {
        if (!cancelled) setRestaurantName(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [restaurantId]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      const existing = localStorage.getItem(joinGuardKey);
      if (!existing) return;

      // Backward compatibility from previous MVP storage format: plain visit id.
      if (!existing.trim().startsWith("{")) {
        const migrated: JoinGuard = {
          visitId: existing,
          lockedUntilMs: Date.now() + JOIN_LOCK_MS,
        };
        localStorage.setItem(joinGuardKey, JSON.stringify(migrated));
        setJoinGuard(migrated);
        return;
      }

      const parsed = JSON.parse(existing) as Partial<JoinGuard>;
      if (
        typeof parsed.visitId !== "string" ||
        typeof parsed.lockedUntilMs !== "number"
      ) {
        localStorage.removeItem(joinGuardKey);
        return;
      }
      if (Date.now() >= parsed.lockedUntilMs) {
        localStorage.removeItem(joinGuardKey);
        return;
      }
      setJoinGuard({
        visitId: parsed.visitId,
        lockedUntilMs: parsed.lockedUntilMs,
      });
    } catch {
      /* ignore storage errors */
    }
  }, [joinGuardKey]);

  const isLocked = Boolean(joinGuard && nowMs < joinGuard.lockedUntilMs);

  useEffect(() => {
    if (!joinGuard) return;
    if (nowMs < joinGuard.lockedUntilMs) return;
    try {
      localStorage.removeItem(joinGuardKey);
    } catch {
      /* ignore storage errors */
    }
    setJoinGuard(null);
  }, [joinGuard, joinGuardKey, nowMs]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (joinGuard && nowMs < joinGuard.lockedUntilMs) {
      setError(
        `This device cannot re-join yet. Try again after ${new Date(
          joinGuard.lockedUntilMs
        ).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const visit = await joinQueue({
        restaurant_id: restaurantId,
        name,
        phone: phone.trim() || undefined,
        party_size: partySize,
      });
      try {
        const guard: JoinGuard = {
          visitId: visit.id,
          lockedUntilMs: Date.now() + JOIN_LOCK_MS,
        };
        localStorage.setItem(joinGuardKey, JSON.stringify(guard));
        setJoinGuard(guard);
      } catch {
        /* ignore storage errors */
      }
      router.push(`/status/${visit.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join queue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card-surface bg-zinc-900/80 p-6 text-zinc-100 shadow-lg shadow-black/25">
      {restaurantName ? (
        <p className="text-base text-zinc-300">
          You are joining{" "}
          <strong className="text-zinc-100">{restaurantName}</strong>
        </p>
      ) : (
        <p className="text-base text-zinc-300">Restaurant lookup…</p>
      )}
      {isLocked && joinGuard ? (
        <div className="mt-4 space-y-3 rounded-lg border border-cyan-900/60 bg-cyan-950/40 p-4">
          <p className="text-base font-medium text-cyan-200">
            This device has already submitted this form.
          </p>
          <p className="text-base text-cyan-100/90">
            You can fill the form again after{" "}
            <strong>
              {new Date(joinGuard.lockedUntilMs).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              })}
            </strong>
            .
          </p>
          <button
            type="button"
            className="rounded-lg bg-cyan-700 px-3 py-2.5 text-base font-medium text-white hover:bg-cyan-600"
            onClick={() => router.push(`/status/${joinGuard.visitId}`)}
          >
            View your queue status
          </button>
        </div>
      ) : (
        <form className="mt-4 grid gap-4" onSubmit={onSubmit}>
        <label className="flex flex-col gap-1.5 text-base">
          <span className="text-zinc-300">Name</span>
          <input
            required
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base text-zinc-100 outline-none ring-cyan-600 focus:ring-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-base">
          <span className="text-zinc-300">WhatsApp number (optional)</span>
          <input
            type="tel"
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base text-zinc-100 outline-none ring-cyan-600 focus:ring-2"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            placeholder="+91XXXXXXXXXX"
          />
          <span className="text-sm leading-relaxed text-zinc-400">
            If the restaurant has messaging enabled, we&apos;ll WhatsApp you when
            your table is ready — including when your phone is locked (you still
            need signal). No spam beyond this visit.
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-base">
          <span className="text-zinc-300">Party size</span>
          <input
            type="number"
            min={1}
            max={50}
            required
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base text-zinc-100 outline-none ring-cyan-600 focus:ring-2"
            value={partySize}
            onChange={(e) => setPartySize(Number(e.target.value))}
          />
        </label>
        {error ? (
          <p className="text-base text-rose-300">{error}</p>
        ) : null}
        <p className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2.5 text-sm leading-relaxed text-zinc-300">
          By joining, you agree to receive waitlist updates for this visit. You
          can leave the line anytime on the next screen.
        </p>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-cyan-700 px-4 py-3 text-base font-medium text-white hover:bg-cyan-600 disabled:opacity-50"
        >
          {loading ? "Joining…" : "Join queue"}
        </button>
        </form>
      )}
    </div>
  );
}
