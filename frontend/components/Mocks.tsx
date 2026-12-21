export function DashboardMock() {
  const rows = [
    { n: 1, name: "Priya S.", meta: "Party of 2 · ready now", tag: "Telegram", active: true },
    { n: 2, name: "Rahul V.", meta: "Party of 4 · ~12 min", tag: "Telegram" },
    { n: 3, name: "Ananya I.", meta: "Party of 3 · ~29 min", tag: "" },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
      <div className="flex items-center gap-1.5 border-b border-zinc-800 bg-zinc-900/70 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
        <span className="ml-3 text-xs text-zinc-500">Dashboard · Demo Bistro</span>
      </div>
      <div className="grid grid-cols-3 gap-3 p-4">
        {[
          ["Waiting", "3"],
          ["Guests", "9"],
          ["Seated today", "14"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2.5">
            <p className="text-[11px] text-zinc-500">{k}</p>
            <p className="text-xl font-semibold tabular-nums text-white">{v}</p>
          </div>
        ))}
      </div>
      <ul className="divide-y divide-zinc-800/80 border-t border-zinc-800">
        {rows.map((r) => (
          <li
            key={r.n}
            style={{ animationDelay: `${600 + r.n * 250}ms` }}
            className="anim-row flex items-center gap-3 px-4 py-3"
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${
                r.active ? "anim-pulse-ring bg-cyan-500 text-zinc-950" : "bg-zinc-800 text-zinc-300"
              }`}
            >
              {r.n}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-100">{r.name}</p>
              <p className="truncate text-xs text-zinc-500">
                {r.meta}
                {r.tag ? <span className="ml-2 text-sky-400">{r.tag} ✓</span> : null}
              </p>
            </div>
            <span className="hidden rounded-md border border-zinc-700 px-2 py-1 text-xs text-zinc-300 sm:inline">
              Table ready
            </span>
            <span className="rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white">
              Seat
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PhoneMock() {
  return (
    <div className="mx-auto w-[300px] rounded-[2.4rem] border border-zinc-700 bg-zinc-950 p-2.5 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
      <div className="rounded-[1.7rem] bg-zinc-900 px-5 pb-6 pt-8">
        <p className="text-center text-[11px] uppercase tracking-widest text-zinc-500">
          Demo Bistro
        </p>
        <p className="mt-3 text-center text-xs text-zinc-400">Your position</p>
        <p className="text-center text-7xl font-semibold tabular-nums text-cyan-400">#2</p>
        <p className="mt-1 text-center text-sm text-zinc-300">About 12 min</p>
        <div className="mt-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-zinc-300">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-950 text-[10px] text-emerald-300">✓</span>
            Joined the queue
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-white">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-cyan-900 text-[10px] text-cyan-300">•</span>
            Waiting
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-zinc-800 text-[10px]">•</span>
            Seated
          </div>
        </div>
        <div className="mt-5 rounded-lg bg-sky-600 py-2 text-center text-xs font-semibold text-white">
          Get Telegram alerts
        </div>
      </div>
    </div>
  );
}

