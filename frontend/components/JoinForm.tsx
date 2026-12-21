"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getRestaurant, getVisitStatus, joinQueue } from "@/services/api";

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

  // The lock only applies while the earlier visit is still waiting.
  const guardVisitId = joinGuard?.visitId;
  useEffect(() => {
    if (!guardVisitId) return;
    let cancelled = false;
    getVisitStatus(guardVisitId)
      .then((st) => {
        if (cancelled || st.visit.status === "waiting") return;
        localStorage.removeItem(joinGuardKey);
        setJoinGuard(null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof Error && /not found/i.test(err.message)) {
          localStorage.removeItem(joinGuardKey);
          setJoinGuard(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [guardVisitId, joinGuardKey]);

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
        party_size: partySize,
        phone: phone.trim() || undefined,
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
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-zinc-100 shadow-xl shadow-black/30">
      <p className="text-xs uppercase tracking-wider text-zinc-500">Joining</p>
      <p className="mt-0.5 text-xl font-semibold text-white">
        {restaurantName ?? "Loading…"}
      </p>
      {isLocked && joinGuard ? (
        <div className="mt-5 space-y-4 rounded-xl border border-cyan-900/60 bg-cyan-950/30 p-5">
          <p className="text-lg font-semibold text-cyan-100">
            You&apos;re already in line
          </p>
          <p className="text-sm text-cyan-100/80">
            This phone joined the waitlist earlier. Open your status page to
            see your position or leave the line.
          </p>
          <button
            type="button"
            className="w-full rounded-lg bg-cyan-500 px-4 py-3.5 text-base font-semibold text-zinc-950 hover:bg-cyan-400"
            onClick={() => router.push(`/status/${joinGuard.visitId}`)}
          >
            View my place in line
          </button>
        </div>
      ) : (
        <form className="mt-4 grid gap-4" onSubmit={onSubmit}>
        <label className="flex flex-col gap-1.5 text-base">
          <span className="text-zinc-300">Name</span>
          <input
            required
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-3 text-base text-zinc-100 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-base">
          <span className="text-zinc-300">
            Phone number <span className="text-zinc-500">(optional)</span>
          </span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            maxLength={32}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-3 text-base text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        <div className="flex flex-col gap-1.5 text-base">
          <span className="text-zinc-300">Party size</span>
          <div className="flex items-center justify-between rounded-lg border border-zinc-700 bg-zinc-950 p-1.5">
            <button
              type="button"
              aria-label="Fewer guests"
              onClick={() => setPartySize((n) => Math.max(1, n - 1))}
              className="h-11 w-11 rounded-md text-2xl text-zinc-200 hover:bg-zinc-800"
            >
              −
            </button>
            <span className="text-xl font-semibold tabular-nums text-white">
              {partySize}
            </span>
            <button
              type="button"
              aria-label="More guests"
              onClick={() => setPartySize((n) => Math.min(50, n + 1))}
              className="h-11 w-11 rounded-md text-2xl text-zinc-200 hover:bg-zinc-800"
            >
              +
            </button>
          </div>
        </div>
        {error ? (
          <p className="text-base text-rose-300">{error}</p>
        ) : null}
        <p className="text-xs leading-relaxed text-zinc-500">
          We use your name and number only for this visit. You can leave the line from the
          next screen.
        </p>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-cyan-500 px-4 py-3.5 text-base font-semibold text-zinc-950 transition hover:bg-cyan-400 disabled:opacity-50"
        >
          {loading ? "Joining…" : "Join queue"}
        </button>
        </form>
      )}
    </div>
  );
}
