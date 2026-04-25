import Image from "next/image";

type QueueLessLogoProps = {
  compact?: boolean;
};

export function QueueLessLogo({ compact = false }: QueueLessLogoProps) {
  return (
    <div className="flex items-center gap-3">
      <Image
        src="/logo.svg"
        alt="QueueLess logo"
        width={44}
        height={44}
        className="h-11 w-11 rounded-xl object-cover"
        priority
      />
      <div className="leading-tight">
        <p className="font-display text-xl font-semibold tracking-tight text-white">
          QueueLess
        </p>
        {!compact ? (
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-300">
            Faster Guest Flow
          </p>
        ) : null}
      </div>
    </div>
  );
}
