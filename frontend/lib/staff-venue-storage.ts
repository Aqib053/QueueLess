const KEY = "queueless_staff_venue_v1";

export type StaffVenueRecord = {
  id: string;
  name: string;
};

export function saveStaffVenue(record: StaffVenueRecord): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(record));
  } catch {
    /* private mode / quota */
  }
}

export function loadStaffVenue(): StaffVenueRecord | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as StaffVenueRecord;
    if (data?.id && typeof data.id === "string") {
      return { id: data.id, name: typeof data.name === "string" ? data.name : "" };
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function clearStaffVenue(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
