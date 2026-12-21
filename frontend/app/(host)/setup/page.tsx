import { SetupCard } from "@/components/SetupCard";
import { ServiceSetupChecklist } from "@/components/ServiceSetupChecklist";

export default function StaffHomePage() {
  return (
    <main className="mx-auto max-w-[1680px] px-6 py-10 pb-20 sm:px-10">
      <header className="max-w-2xl">
        <p className="text-sm font-medium text-cyan-300">Staff setup</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Create your venue, share one QR
        </h1>
        <p className="mt-3 text-base leading-relaxed text-zinc-400">
          Create your venue once, then run the line from the dashboard.
        </p>
      </header>
      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]">
        <SetupCard />
        <ServiceSetupChecklist />
      </div>
    </main>
  );
}
