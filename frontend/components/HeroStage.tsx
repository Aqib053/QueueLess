"use client";

import { useEffect, useState } from "react";
import { DashboardMock, PhoneMock } from "@/components/Mocks";

const SCREENS = [
  { key: "staff", label: "Staff dashboard" },
  { key: "guest", label: "Guest phone" },
] as const;

/** Shows one screen at a time and fades between them. */
export function HeroStage() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(
      () => setActive((a) => (a + 1) % SCREENS.length),
      5500
    );
    return () => window.clearInterval(t);
  }, [paused]);

  const layer = (i: number) =>
    `absolute inset-0 flex items-center justify-center transition-all duration-700 ease-out ${
      active === i
        ? "opacity-100 scale-100 blur-0"
        : "pointer-events-none opacity-0 scale-95 blur-sm"
    }`;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative h-[470px] sm:h-[500px]">
        <div className={layer(0)} aria-hidden={active !== 0}>
          <div className="w-full">
            <DashboardMock />
          </div>
        </div>
        <div className={layer(1)} aria-hidden={active !== 1}>
          <div className="origin-center scale-[1.05]">
            <PhoneMock />
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-center gap-2">
        {SCREENS.map((sc, i) => (
          <button
            key={sc.key}
            type="button"
            onClick={() => setActive(i)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
              active === i
                ? "border-cyan-500/60 bg-cyan-500/10 text-cyan-200"
                : "border-zinc-700 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {sc.label}
          </button>
        ))}
      </div>
    </div>
  );
}
