import { StatusClient } from "@/components/StatusClient";

type Props = { params: Promise<{ visitId: string }> };

export default async function GuestStatusPage({ params }: Props) {
  const { visitId } = await params;
  return (
    <div className="px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-xl">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Your place in line
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-center text-base leading-relaxed text-zinc-300">
          Keep this page open. It shows when your table is ready.
        </p>
        <div className="mx-auto mt-8 w-full max-w-md">
          <StatusClient visitId={visitId} />
        </div>
      </div>
    </div>
  );
}
