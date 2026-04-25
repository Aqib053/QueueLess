import type { Metadata } from "next";
import { UserButton } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { Toaster } from "sonner";
import { StaffNavExtras } from "@/components/StaffNavExtras";

export const metadata: Metadata = {
  title: "Staff — QueueLess",
  description:
    "Staff-only: venue QR, live waitlist, table ready & WhatsApp notifications",
};

export default function HostLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="host-shell min-h-screen text-zinc-100">
      <header className="sticky top-0 z-10 border-b border-zinc-800/90 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-4">
            <Link href="/" className="flex shrink-0 items-center gap-2.5 text-white">
              <Image
                src="/logo.svg"
                alt="QueueLess logo"
                width={26}
                height={26}
                className="h-6 w-6 rounded-md object-cover"
                priority
              />
              <span className="font-display text-lg font-semibold tracking-tight">
                QueueLess
              </span>
            </Link>
            <StaffNavExtras />
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="rounded-full border border-zinc-700/80 bg-zinc-900 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
              Staff
            </span>
            <UserButton
              appearance={{
                elements: {
                  userButtonAvatarBox:
                    "h-8 w-8 ring-1 ring-zinc-700/70 ring-offset-0",
                },
              }}
            />
          </div>
        </div>
      </header>
      {children}
      <Toaster
        theme="dark"
        richColors
        closeButton
        position="top-right"
        toastOptions={{ classNames: { toast: "host-toast" } }}
      />
    </div>
  );
}
