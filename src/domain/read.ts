export type UnknownRecord = Record<string, unknown>;

export const DEFAULT_TEXT_LENGTH = 160;

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function asRecord(value: unknown): UnknownRecord {
  return isRecord(value) ? value : {};
}

export function clamp(value: number, minimum: number, maximum: number): number {
  const lower = Math.min(minimum, maximum);
  const upper = Math.max(minimum, maximum);
  if (!Number.isFinite(value)) {
    return lower;
  }
  return Math.min(upper, Math.max(lower, value));
}

export function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function readFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function readBoundedNumber(
  value: unknown,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  return clamp(readFiniteNumber(value, fallback), minimum, maximum);
}

export function readNumeric(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function readInteger(
  value: unknown,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.max(minimum, Math.min(maximum, Math.round(parsed)));
}

export function readString(value: unknown, maxLength = Number.POSITIVE_INFINITY): string {
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

export function readText(
  value: unknown,
  fallback: string,
  maxLength = DEFAULT_TEXT_LENGTH,
): string {
  if (typeof value !== "string") {
    return fallback;
  }
  return value.trim().slice(0, maxLength) || fallback;
}

export function readOptionalText(value: unknown, maxLength = DEFAULT_TEXT_LENGTH): string | null {
  if (typeof value !== "string") {
    return null;
  }
  return value.trim().slice(0, maxLength) || null;
}

export function readStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

export function readColor(value: unknown, fallback: string): string {
  if (typeof value === "string" && /^#[\da-f]{6}$/i.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return fallback;
}

export function readDate(value: unknown, fallback: string): string {
  return typeof value === "string" && Number.isFinite(Date.parse(value))
    ? new Date(value).toISOString()
    : fallback;
}

export function readUniqueId(value: unknown, fallback: string, usedIds: Set<string>): string {
  const candidate = readText(value, fallback);
  let id = candidate;
  let suffix = 2;
  while (usedIds.has(id)) {
    id = `${candidate}-${suffix}`;
    suffix += 1;
  }
  usedIds.add(id);
  return id;
}
