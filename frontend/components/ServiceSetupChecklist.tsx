"use client";

import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "queueless_service_setup_checklist_v1";

const checklistItems = [
  { id: "printed_qr", label: "QR code printed or visible at host stand" },
  { id: "test_join", label: "Test join from a guest phone completed" },
  { id: "telegram_ready", label: "Telegram table-ready alert test completed" },
  { id: "host_trained", label: "Host stand knows the Table ready, Seat and No-show buttons" },
] as const;

type ChecklistId = (typeof checklistItems)[number]["id"];

export function ServiceSetupChecklist() {
  const [checked, setChecked] = useState<Record<ChecklistId, boolean>>({
    printed_qr: false,
    test_join: false,
    telegram_ready: false,
    host_trained: false,
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Record<ChecklistId, boolean>>;
      setChecked((prev) => ({ ...prev, ...parsed }));
    } catch {
      /* ignore storage parse errors */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
    } catch {
      /* ignore storage write errors */
    }
  }, [checked]);

  const doneCount = useMemo(
    () => checklistItems.filter((item) => checked[item.id]).length,
    [checked]
  );

  const pct = Math.round((doneCount / checklistItems.length) * 100);

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold text-white">Ready for service</h2>
        <span className="text-xs tabular-nums text-zinc-500">
          {doneCount}/{checklistItems.length}
        </span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-800">
        <div
          className="h-full rounded-full bg-cyan-500 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <ul className="mt-4 space-y-1">
        {checklistItems.map((item) => (
          <li key={item.id}>
            <label
              htmlFor={`check-${item.id}`}
              className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg px-2 py-2.5 text-sm transition hover:bg-zinc-800/50 ${
                checked[item.id] ? "text-zinc-500 line-through" : "text-zinc-200"
              }`}
            >
              <input
                id={`check-${item.id}`}
                type="checkbox"
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-zinc-600 bg-zinc-950 text-cyan-500 focus:ring-cyan-500"
                checked={checked[item.id]}
                onChange={(e) =>
                  setChecked((prev) => ({ ...prev, [item.id]: e.target.checked }))
                }
              />
              {item.label}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
