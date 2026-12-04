export function rangesOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function enumerateWindowSlots(params: {
  windows: Array<{ start: Date; end: Date }>;
  durationMinutes: number;
  stepMinutes?: number;
  bufferBeforeMinutes?: number;
  bufferAfterMinutes?: number;
  earliest: Date;
  busy: Array<{ start: Date; end: Date }>;
}): Array<{ startsAt: Date; endsAt: Date }> {
  const step = params.stepMinutes ?? 30;
  const durationMs = params.durationMinutes * 60_000;
  const beforeMs = (params.bufferBeforeMinutes ?? 0) * 60_000;
  const afterMs = (params.bufferAfterMinutes ?? 0) * 60_000;
  const out: Array<{ startsAt: Date; endsAt: Date }> = [];
  const seen = new Set<number>();

  for (const window of params.windows) {
    for (
      let t = window.start.getTime();
      t + durationMs <= window.end.getTime();
      t += step * 60_000
    ) {
      const startsAt = new Date(t);
      const endsAt = new Date(t + durationMs);
      if (startsAt < params.earliest) continue;
      const blockStart = new Date(t - beforeMs);
      const blockEnd = new Date(t + durationMs + afterMs);
      const conflict = params.busy.some((row) =>
        rangesOverlap(blockStart, blockEnd, row.start, row.end),
      );
      if (conflict) continue;
      if (seen.has(t)) continue;
      seen.add(t);
      out.push({ startsAt, endsAt });
    }
  }

  out.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  return out;
}

export const WEEKDAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
