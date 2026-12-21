import { HostDashboard } from "@/components/HostDashboard";

type Props = { params: Promise<{ restaurantId: string }> };

export default async function StaffDashboardPage({ params }: Props) {
  const { restaurantId } = await params;
  return (
    <div className="px-4 py-8 pb-16">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="border-b border-zinc-800/80 pb-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Operations
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Desk view: guest QR, walk-ins, and the live line. Guests use the
            light check-in app; you manage status here.{" "}
            <strong className="font-medium text-zinc-300">Table ready</strong>{" "}
            pings the guest on Telegram if they linked it.
          </p>
        </header>
        <HostDashboard restaurantId={restaurantId} />
      </div>
    </div>
  );
}
