"use client";

import { useState } from "react";

type FormState = {
  name: string;
  restaurant: string;
  city: string;
  phone: string;
  email: string;
  message: string;
};

const CONTACT_EMAIL = "queuelessteam@gmail.com";

const initialState: FormState = {
  name: "",
  restaurant: "",
  city: "",
  phone: "",
  email: "",
  message: "",
};

export function WebsiteDemoForm() {
  const [form, setForm] = useState<FormState>(initialState);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const subject = encodeURIComponent(
      `QueueLess demo request from ${form.restaurant || form.name}`
    );
    const body = encodeURIComponent(
      [
        "New QueueLess demo request",
        "",
        `Name: ${form.name}`,
        `Restaurant: ${form.restaurant}`,
        `City: ${form.city}`,
        `Phone: ${form.phone}`,
        `Email: ${form.email}`,
        `Message: ${form.message || "-"}`,
      ].join("\n")
    );

    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }

  return (
    <form
      className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8"
      onSubmit={submit}
    >
      <p className="text-lg font-semibold text-white">Request a demo</p>
      <p className="mt-1 text-sm text-zinc-400">
        We reply by email, usually within a day.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm text-zinc-300">
          Name
          <input
            required
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-zinc-300">
          Restaurant
          <input
            required
            value={form.restaurant}
            onChange={(e) => update("restaurant", e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-zinc-300">
          City
          <input
            required
            value={form.city}
            onChange={(e) => update("city", e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-zinc-300">
          Phone
          <input
            required
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
          />
        </label>
        <label className="sm:col-span-2 flex flex-col gap-1 text-sm text-zinc-300">
          Email
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
          />
        </label>
        <label className="sm:col-span-2 flex flex-col gap-1 text-sm text-zinc-300">
          Message (optional)
          <textarea
            rows={3}
            value={form.message}
            onChange={(e) => update("message", e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
          />
        </label>
      </div>

      <button
        type="submit"
        className="mt-5 w-full rounded-lg bg-cyan-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-400"
      >
        Send request
      </button>
    </form>
  );
}
