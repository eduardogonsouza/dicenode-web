export interface NumberBounds {
  min?: number;
  max?: number;
}

export function readNumber(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  if (!trimmed) {
    return null;
  }
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function clampNumber(value: number, { min, max }: NumberBounds): number {
  return Math.min(
    max ?? Number.POSITIVE_INFINITY,
    Math.max(min ?? Number.NEGATIVE_INFINITY, value),
  );
}

export function withinBounds(value: number, bounds: NumberBounds): boolean {
  return clampNumber(value, bounds) === value;
}
