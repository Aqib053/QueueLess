import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { WebsiteDemoForm } from "@/components/WebsiteDemoForm";

export const metadata: Metadata = {
  title: "QueueLess — QR waitlist for restaurants",
  description:
    "QueueLess helps restaurants reduce waitline chaos with QR check-ins and live queue operations.",
};

const demoId = process.env.NEXT_PUBLIC_DEMO_RESTAURANT_ID?.trim();

export default function WebsitePage() {
  return (
    <main className="host-shell min-h-screen px-4 py-8 text-zinc-100">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <section className="overflow-hidden rounded-[2rem] border border-zinc-800/90 bg-[radial-gradient(circle_at_75%_15%,rgba(34,211,238,0.16),transparent_35%),radial-gradient(circle_at_90%_85%,rgba(59,130,246,0.15),transparent_40%),linear-gradient(165deg,#04060d_0%,#080d1a_45%,#0a1021_100%)] p-6 shadow-[0_30px_80px_rgba(0,0,0,0.55)] sm:p-10">
          <div className="flex items-center justify-between gap-3">
            <Image
              src="/logo.svg"
              alt="QueueLess logo"
              width={48}
              height={48}
              className="h-12 w-12 rounded-xl object-cover"
              priority
            />
            <div>
              <p className="font-display text-2xl font-semibold text-white">
                QueueLess
              </p>
              <p className="text-sm text-zinc-300">
                QR Waitlist for Faster Guest Flow
              </p>
            </div>
            <div className="hidden rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200 sm:block">
              Live Product
            </div>
          </div>

          <div className="mt-8 grid items-end gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200/90">
                Restaurant Operations
              </p>
              <h1 className="font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">
                Engineered for speed. Designed for host desk clarity.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
                QueueLess transforms manual queue handling into a live, visual
                flow: guests join through QR and staff manage walk-ins, table
                ready alerts, and seating in one dashboard.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                {demoId ? (
                  <Link
                    href={`/join/${demoId}`}
                    className="rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-[0_8px_30px_rgba(34,211,238,0.35)] hover:bg-cyan-400"
                  >
                    Try the guest check-in →
                  </Link>
                ) : null}
                <Link
                  href="/setup"
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  Staff sign in
                </Link>
                <a
                  href="mailto:queuelessteam@gmail.com"
                  className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-5 py-3 text-sm font-medium text-cyan-200 hover:bg-cyan-500/20"
                >
                  Contact: queuelessteam@gmail.com
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-700/80 bg-zinc-950/70 p-5">
              <p className="text-xs uppercase tracking-[0.22em] text-zinc-400">
                Snapshot
              </p>
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                  <p className="text-sm text-zinc-400">Queue visibility</p>
                  <p className="mt-1 text-2xl font-semibold text-white">Real-time</p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                  <p className="text-sm text-zinc-400">Guest onboarding</p>
                  <p className="mt-1 text-2xl font-semibold text-white">QR-first</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            "QR guest check-in in seconds",
            "Live queue visibility with ETA updates",
            "Fast walk-in + seat + no-show actions",
            "Cleaner operations during peak hours",
          ].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4"
            >
              <p className="text-sm text-zinc-200">{item}</p>
            </div>
          ))}
        </section>

        <section className="rounded-3xl border border-zinc-800/90 bg-zinc-950/70 p-6 sm:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300/90">
              Product Walkthrough
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
              Scroll through staff and guest flows in a 3D visual style.
            </h2>
            <p className="mt-3 text-zinc-300">
              QueueLess is built for two surfaces: a fast staff operations panel
              and a clear customer status journey.
            </p>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="relative h-[460px] rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-zinc-400">
                Staff Dashboard
              </p>
              <div className="mt-4 space-y-4 overflow-y-auto pr-2 h-[390px]">
                <div className="sticky top-3 rounded-2xl border border-cyan-900/50 bg-[linear-gradient(170deg,#111827_10%,#0f172a_90%)] p-4 shadow-[0_16px_40px_rgba(0,0,0,0.45)] [transform:perspective(1200px)_rotateX(8deg)_rotateY(-12deg)]">
                  <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/90">
                    Live Queue
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    12 parties waiting
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    Real-time queue with ETA and one-click actions.
                  </p>
                </div>
                <div className="sticky top-16 rounded-2xl border border-zinc-700 bg-zinc-900 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.45)] [transform:perspective(1200px)_rotateX(8deg)_rotateY(-10deg)]">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                    Walk-ins
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    Add guest in seconds
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    Name, party size, optional phone — straight into the queue.
                  </p>
                </div>
                <div className="sticky top-28 rounded-2xl border border-zinc-700 bg-zinc-900 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.45)] [transform:perspective(1200px)_rotateX(8deg)_rotateY(-8deg)]">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                    Controls
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    Table ready • Seat • No-show
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    Faster floor coordination during peak service.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative h-[460px] rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-zinc-400">
                Customer Dashboard
              </p>
              <div className="mt-4 space-y-4 overflow-y-auto pr-2 h-[390px]">
                <div className="sticky top-3 rounded-2xl border border-cyan-900/50 bg-[linear-gradient(170deg,#0f172a_0%,#111827_100%)] p-4 shadow-[0_16px_40px_rgba(0,0,0,0.45)] [transform:perspective(1200px)_rotateX(8deg)_rotateY(12deg)]">
                  <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/90">
                    QR Check-in
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    Join queue in under 20 seconds
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    Lightweight form, plus one-tap Telegram alerts.
                  </p>
                </div>
                <div className="sticky top-16 rounded-2xl border border-zinc-700 bg-zinc-900 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.45)] [transform:perspective(1200px)_rotateX(8deg)_rotateY(10deg)]">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                    Live Status
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    Position and ETA updates automatically
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    Guests always know when to return.
                  </p>
                </div>
                <div className="sticky top-28 rounded-2xl border border-zinc-700 bg-zinc-900 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.45)] [transform:perspective(1200px)_rotateX(8deg)_rotateY(8deg)]">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                    Better Experience
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    Less confusion, smoother arrivals
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    Transparent wait flow improves trust.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <WebsiteDemoForm />
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-300">
              Contact
            </p>
            <p className="mt-3 text-zinc-300">
              For partnerships, pilots, and onboarding support, email us at:
            </p>
            <a
              href="mailto:queuelessteam@gmail.com"
              className="mt-3 inline-block text-cyan-300 underline decoration-cyan-500/60 underline-offset-4"
            >
              queuelessteam@gmail.com
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
