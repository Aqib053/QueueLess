import { HostDashboard } from "@/components/HostDashboard";

type Props = { params: Promise<{ restaurantId: string }> };

export default async function StaffDashboardPage({ params }: Props) {
  const { restaurantId } = await params;
  return (
    <div className="px-6 py-8 pb-16 sm:px-10">
      <div className="mx-auto max-w-[1680px]">
        <HostDashboard restaurantId={restaurantId} />
      </div>
    </div>
  );
}
