"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { loadStaffVenue } from "@/lib/staff-venue-storage";

export function StaffNavExtras() {
  const pathname = usePathname();
  const [venue, setVenue] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    setVenue(loadStaffVenue());
  }, [pathname]);

  if (!venue) return null;

  const onDashboard = pathname?.startsWith(`/host/${venue.id}`);

  return (
    <nav className="flex items-center gap-2 text-sm" aria-label="Staff shortcuts">
      {onDashboard ? (
        <Link
          href="/setup"
          className="rounded-lg px-3 py-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
        >
          Setup & QR
        </Link>
      ) : (
        <Link
          href={`/host/${venue.id}`}
          className="rounded-lg px-3 py-1.5 font-medium text-cyan-300 transition hover:bg-zinc-800 hover:text-cyan-200"
        >
          Open dashboard
          <span className="ml-1.5 hidden font-normal text-zinc-500 sm:inline">
            · {venue.name}
          </span>
        </Link>
      )}
    </nav>
  );
}
