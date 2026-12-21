import { HostDashboard } from "@/components/HostDashboard";

type Props = { params: Promise<{ restaurantId: string }> };

export default async function StaffDashboardPage({ params }: Props) {
  const { restaurantId } = await params;
  return (
    <div className="px-6 py-8 pb-16 sm:px-10">
      <div className="mx-auto max-w-[1680px] space-y-8">
        <header className="border-b border-zinc-800/80 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Operations
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Guest QR, walk-ins and the live line.{" "}
            <strong className="font-medium text-zinc-300">Table ready</strong>{" "}
            pings the guest on Telegram if they linked it.
          </p>
        </header>
        <HostDashboard restaurantId={restaurantId} />
      </div>
    </div>
  );
}
