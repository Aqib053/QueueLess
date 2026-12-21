import { JoinForm } from "@/components/JoinForm";

type Props = { params: Promise<{ restaurantId: string }> };

export default async function GuestJoinPage({ params }: Props) {
  const { restaurantId } = await params;
  return (
    <div className="px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-xl">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Join the waitlist
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-center text-base leading-relaxed text-zinc-300">
          Add your <strong className="text-zinc-200">name</strong> and{" "}
          <strong className="text-zinc-200">party size</strong>{" "}to join the line.
          Next you&apos;ll see your position, and you can turn on Telegram
          alerts for when your table is ready.
        </p>
        <div className="mx-auto mt-8 w-full max-w-md">
          <JoinForm restaurantId={restaurantId} />
        </div>
      </div>
    </div>
  );
}
