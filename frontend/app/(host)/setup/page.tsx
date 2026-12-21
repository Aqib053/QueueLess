import { SetupCard } from "@/components/SetupCard";
import { ServiceSetupChecklist } from "@/components/ServiceSetupChecklist";

export default function StaffHomePage() {
  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 pb-16">
      <section className="rounded-3xl border border-zinc-800/90 bg-zinc-950/80 px-6 py-6 shadow-[0_22px_56px_rgba(0,0,0,0.5)] sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300/90">
          Staff setup
        </p>
        <h1 className="mt-2.5 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
          Create your venue, share one QR.
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
          Staff only. Set up once, then run daily operations from dashboard.
        </p>
      </section>

      <SetupCard />
      <ServiceSetupChecklist />
    </main>
  );
}
