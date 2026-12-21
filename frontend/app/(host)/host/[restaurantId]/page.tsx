import { HostDashboard } from "@/components/HostDashboard";

type Props = { params: Promise<{ restaurantId: string }> };

export default async function StaffDashboardPage({ params }: Props) {
  const { restaurantId } = await params;
  return (
    <div className="px-4 py-6 pb-28 sm:px-8 lg:px-10 lg:py-8 lg:pb-16">
      <div className="mx-auto max-w-[1680px]">
        <HostDashboard restaurantId={restaurantId} />
      </div>
    </div>
  );
}
