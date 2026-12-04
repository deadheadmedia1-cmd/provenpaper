export function isReservationBlocking(
  row: {
    status: string;
    hold_expires_at?: string | null;
    starts_at: string;
    ends_at?: string;
  },
  now = new Date(),
): boolean {
  if (row.status === "confirmed") return true;
  if (row.status === "hold") {
    return Boolean(row.hold_expires_at && new Date(row.hold_expires_at) > now);
  }
  return false;
}

export function occupancyOnLocalDay(
  reservations: Array<{
    starts_at: string;
    status: string;
    hold_expires_at?: string | null;
  }>,
  dateLocal: string,
  timeZone: string,
  now = new Date(),
): number {
  return reservations.filter((row) => {
    if (!isReservationBlocking(row, now)) return false;
    const day = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(row.starts_at));
    return day === dateLocal;
  }).length;
}
