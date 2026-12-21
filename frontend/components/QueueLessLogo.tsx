import Image from "next/image";

type QueueLessLogoProps = {
  compact?: boolean;
};

export function QueueLessLogo({ compact = false }: QueueLessLogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <Image
        src="/logo.svg"
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 rounded-lg object-cover"
        priority
      />
      <div className="leading-tight">
        <p className="text-lg font-semibold tracking-tight text-white">
          QueueLess
        </p>
        {!compact ? (
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
            QR waitlist
          </p>
        ) : null}
      </div>
    </div>
  );
}
