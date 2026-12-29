const DAY_MS = 24 * 60 * 60 * 1_000;
const ORPHAN_DAYS = 7;
const CACHE_DAYS = 30;

interface AudioDates {
  cachedAt?: number;
  orphanedAt?: number;
}

export function audioFate<T extends AudioDates>(
  row: T,
  used: boolean,
  now: number,
): T | "delete" | null {
  if (used) {
    return row.orphanedAt === undefined ? null : { ...row, orphanedAt: undefined };
  }
  if (row.cachedAt !== undefined) {
    return now - row.cachedAt > CACHE_DAYS * DAY_MS ? "delete" : null;
  }
  if (row.orphanedAt === undefined) {
    return { ...row, orphanedAt: now };
  }
  return now - row.orphanedAt > ORPHAN_DAYS * DAY_MS ? "delete" : null;
}
