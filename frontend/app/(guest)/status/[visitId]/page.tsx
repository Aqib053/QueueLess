import { StatusClient } from "@/components/StatusClient";

type Props = { params: Promise<{ visitId: string }> };

export default async function GuestStatusPage({ params }: Props) {
  const { visitId } = await params;
  return (
    <div className="px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-xl">
        <h1 className="text-center font-display text-3xl font-semibold text-white sm:text-4xl">
          Your place in line
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-center text-base leading-relaxed text-zinc-300">
          Keep this page open while you wait. It updates automatically and tells
          you when to return to the host desk.
        </p>
        <div className="mx-auto mt-8 w-full max-w-md">
          <StatusClient visitId={visitId} />
        </div>
      </div>
    </div>
  );
}
