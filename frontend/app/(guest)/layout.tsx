import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Guest check-in — QueueLess",
  description:
    "Scan the venue QR, enter name and party size to join the waitlist",
};

export default function GuestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="guest-shell min-h-screen text-zinc-100">
      <header className="border-b border-zinc-800/90 bg-zinc-950/90 py-4 text-center shadow-sm backdrop-blur">
        <div className="flex items-center justify-center gap-2">
          <Image
            src="/logo.svg"
            alt="QueueLess logo"
            width={22}
            height={22}
            className="h-5.5 w-5.5 rounded object-cover"
            priority
          />
          <p className="font-display text-lg font-semibold tracking-tight text-white">
            QueueLess
          </p>
        </div>
        <p className="text-xs text-zinc-400">Guest check-in</p>
      </header>
      {children}
      <footer className="py-8 text-center text-xs text-zinc-500">
        You’re in the restaurant waitlist · ETA updates automatically
      </footer>
    </div>
  );
}
