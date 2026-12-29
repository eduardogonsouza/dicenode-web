import type { Reading, TransferKind } from "@/types/transfer";

export interface ReviewRow {
  index: number;
  name: string;
  detail: string;
  warnings: string[];
  problem: string | null;
  exists: boolean;
  image: "none" | "ready" | "missing";
}

const HOMEBREW_LIMIT = 500;

export function reviewRows(
  readings: readonly Reading<unknown>[],
  isTaken: (index: number) => boolean,
  imageOf: (index: number) => ReviewRow["image"],
): ReviewRow[] {
  return readings.map(({ name, detail, warnings, problem }, index) => ({
    index,
    name,
    detail,
    warnings,
    problem,
    exists: isTaken(index),
    image: imageOf(index),
  }));
}

export const startingChoice = (rows: readonly ReviewRow[]): ReadonlySet<number> =>
  new Set(rows.filter(({ problem, exists }) => !problem && !exists).map(({ index }) => index));

export function overLimit(kind: TransferKind, existing: number, chosen: number): string | null {
  const free = Math.max(0, HOMEBREW_LIMIT - existing);
  if (kind !== "homebrew" || chosen <= free) return null;
  return free === 0
    ? "Não cabe mais homebrew nesta campanha."
    : `Cabem mais ${free} nesta campanha. Desmarque ${chosen - free}.`;
}
