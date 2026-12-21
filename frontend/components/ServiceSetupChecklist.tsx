"use client";

import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "queueless_service_setup_checklist_v1";

const checklistItems = [
  { id: "printed_qr", label: "QR code printed or visible at host stand" },
  { id: "test_join", label: "Test join from a guest phone completed" },
  { id: "telegram_ready", label: "Telegram table-ready alert test completed" },
  { id: "host_trained", label: "Host knows Seat / No-show / Table ready buttons" },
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

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-6">
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-white">
          Service checklist
        </h2>
        <span className="text-xs text-zinc-500">
          {doneCount}/{checklistItems.length} done
        </span>
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        Quick launch-readiness checks before busy service.
      </p>
      <ul className="mt-4 space-y-3">
        {checklistItems.map((item) => (
          <li key={item.id} className="flex items-start gap-2">
            <input
              id={`check-${item.id}`}
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-zinc-600 bg-zinc-950 text-cyan-500 focus:ring-cyan-500"
              checked={checked[item.id]}
              onChange={(e) =>
                setChecked((prev) => ({ ...prev, [item.id]: e.target.checked }))
              }
            />
            <label
              htmlFor={`check-${item.id}`}
              className="cursor-pointer text-sm text-zinc-300"
            >
              {item.label}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
