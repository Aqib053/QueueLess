import type { Metadata } from "next";
import Link from "next/link";
import { HeroStage } from "@/components/HeroStage";
import { PhoneMock } from "@/components/Mocks";
import { QueueLessLogo } from "@/components/QueueLessLogo";
import { Faq } from "@/components/Faq";
import { Reveal } from "@/components/Reveal";
import { WebsiteDemoForm } from "@/components/WebsiteDemoForm";

export const metadata: Metadata = {
  title: "QueueLess — QR waitlist for restaurants",
  description:
    "QR waitlist for restaurants. Guests join from their phone, staff run the line from one screen.",
};

const demoId = process.env.NEXT_PUBLIC_DEMO_RESTAURANT_ID?.trim();
const CONTACT_EMAIL = "queuelessteam@gmail.com";

const steps = [
  {
    title: "Guest scans the QR",
    body: "The code sits at your entrance. Guests enter a name and party size. No app to install, no account to create.",
  },
  {
    title: "They see their place in line",
    body: "A status page shows position and estimated wait, and refreshes on its own. Guests can link Telegram to get alerts with the phone locked.",
  },
  {
    title: "You call and seat",
    body: "Press Table ready. The guest gets a message and a 10-minute hold starts. Press Seat when they arrive, or No-show if they don't.",
  },
];

const features = [
  {
    title: "Live queue",
    body: "Every waiting party in join order, with position, party size and estimated wait. The list refreshes every few seconds.",
  },
  {
    title: "Wait estimates",
    body: "Calculated from the people ahead, your average table time and your table count. Recalculated after every seat, cancel and no-show.",
  },
  {
    title: "Telegram alerts",
    body: "One tap links a guest's Telegram chat to their place in line. They get a message when the table is ready and a reminder before the hold ends.",
  },
  {
    title: "Walk-ins",
    body: "Add guests who arrive at the desk. They join the same queue and get the same estimates as QR guests.",
  },
  {
    title: "No-show with undo",
    body: "Mark a no-show and get five seconds to undo it before it is saved. Parties that miss the hold window expire automatically.",
  },
  {
    title: "Metrics and audit log",
    body: "Joined, seated and dropped counts for today, a log of who did what, and a CSV export of the current queue.",
  },
];

const facts = [
  { label: "Guest setup", value: "QR scan, no app" },
  { label: "Alerts", value: "Telegram, phone locked" },
  { label: "Estimates", value: "Updated on every change" },
  { label: "Table hold", value: "10 min, configurable" },
];

const faqs = [
  {
    q: "Do guests need to install anything?",
    a: "No. The QR code opens a web page. Telegram is optional and only needed for lock-screen alerts.",
  },
  {
    q: "What if a guest doesn't use Telegram?",
    a: "Their status page still updates every few seconds, and browser notifications work while the tab is open.",
  },
  {
    q: "Who can see the queue?",
    a: "Only signed-in staff who own the venue. Guests see their own position and nobody else's.",
  },
  {
    q: "How accurate are the wait estimates?",
    a: "They are a formula, not a prediction: people ahead × average table time ÷ number of tables. Set the two numbers to match your floor.",
  },
];

export default function LandingPage() {
  return (
    <div className="host-shell min-h-screen text-zinc-100">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-6 sm:px-10 lg:px-16">
          <Link href="/" aria-label="QueueLess home">
            <QueueLessLogo compact />
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-zinc-400 md:flex">
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#faq" className="hover:text-white">FAQ</a>
            <a href="#demo" className="hover:text-white">Book a demo</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/setup"
              className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-zinc-200"
            >
              Staff sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-zinc-800/60">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_80%_0%,rgba(34,211,238,0.14),transparent),radial-gradient(ellipse_60%_50%_at_10%_100%,rgba(59,130,246,0.12),transparent)]" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-14 px-6 py-16 sm:px-10 lg:px-16 lg:grid-cols-2 lg:py-24">
          <div className="anim-hero">
            <p className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/70 px-3 py-1 text-xs font-medium text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Digital waitlist for restaurants
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Replace the paper waitlist with a QR code.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-zinc-300">
              Guests scan at the door, enter their name and party size, and see
              their place in line. Staff run the queue from one screen. When a
              table is ready, the guest gets a Telegram message.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              {demoId ? (
                <Link
                  href={`/join/${demoId}`}
                  className="rounded-lg bg-cyan-500 px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-cyan-400"
                >
                  Try the guest check-in
                </Link>
              ) : null}
              <a
                href="#demo"
                className={`rounded-lg px-6 py-3 text-sm font-semibold ${
                  demoId
                    ? "border border-zinc-700 bg-zinc-900 text-zinc-100 hover:bg-zinc-800"
                    : "bg-cyan-500 text-zinc-950 hover:bg-cyan-400"
                }`}
              >
                Book a demo
              </a>
            </div>
          </div>
          <div className="anim-hero [animation-delay:200ms]">
            <HeroStage />
          </div>
        </div>
      </section>

      {/* Facts */}
      <section className="border-b border-zinc-800/60 bg-zinc-950/60">
        <dl className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-px px-6 py-8 sm:px-10 lg:px-16 lg:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="px-2 py-3">
              <dt className="text-xs uppercase tracking-wider text-zinc-500">{f.label}</dt>
              <dd className="mt-1 text-base font-medium text-white">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-b border-zinc-800/60">
        <div className="mx-auto w-full max-w-[1680px] px-6 py-20 sm:px-10 lg:px-16">
          <p className="text-sm font-medium text-cyan-300">How it works</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Three steps from the door to the table
          </h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title}>
               <Reveal delay={i * 120} className="h-full rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 transition-colors hover:border-zinc-700">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/15 text-sm font-semibold text-cyan-300 ring-1 ring-cyan-500/30">
                  {i + 1}
                </span>
                <h3 className="mt-5 text-lg font-semibold text-white">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-zinc-400">{s.body}</p>
               </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 border-b border-zinc-800/60 bg-zinc-950/50">
        <div className="mx-auto w-full max-w-[1680px] px-6 py-20 sm:px-10 lg:px-16">
          <p className="text-sm font-medium text-cyan-300">Features</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            What staff and guests get
          </h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-800 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 100} className="bg-zinc-950 p-7 transition-colors hover:bg-zinc-900">
                <h3 className="text-base font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{f.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Split showcase */}
      <section className="border-b border-zinc-800/60">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-6 py-20 sm:px-10 lg:px-16 lg:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-cyan-300">For guests</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Guests can leave the host stand
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-zinc-400">
              The status page shows position, estimated wait and a live
              countdown once their table is ready. Guests who link Telegram can
              wait outside or at the bar and still hear about it right away.
            </p>
            <ul className="mt-6 space-y-3 text-zinc-300">
              <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />Position and wait update without a refresh</li>
              <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />Guests can leave the line from the same page</li>
              <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />Works in any phone browser</li>
            </ul>
          </div>
          <Reveal delay={150} className="flex justify-center rounded-3xl border border-zinc-800 bg-zinc-900/40 py-14">
            <PhoneMock />
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-b border-zinc-800/60 bg-zinc-950/50">
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-6 py-20 sm:px-10 lg:px-16 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-sm font-medium text-cyan-300">FAQ</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Common questions
            </h2>
          </div>
          <Reveal>
            <Faq items={faqs} />
          </Reveal>
        </div>
      </section>

      {/* Demo */}
      <section id="demo" className="scroll-mt-20">
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-6 py-20 sm:px-10 lg:px-16 lg:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-cyan-300">Book a demo</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              See it on your own floor plan
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-zinc-400">
              Tell us about your restaurant and we will set up a venue with
              your table count and average table time, then walk you through a
              live queue.
            </p>
            <p className="mt-8 text-sm text-zinc-500">Prefer email?</p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-cyan-300 underline decoration-cyan-500/50 underline-offset-4"
            >
              {CONTACT_EMAIL}
            </a>
          </div>
          <WebsiteDemoForm />
        </div>
      </section>

      <footer className="border-t border-zinc-800/80">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-zinc-500 sm:flex-row sm:px-10 lg:px-16">
          <QueueLessLogo compact />
          <p>© {new Date().getFullYear()} QueueLess</p>
          <Link href="/setup" className="hover:text-zinc-300">Staff sign in</Link>
        </div>
      </footer>
    </div>
  );
}
