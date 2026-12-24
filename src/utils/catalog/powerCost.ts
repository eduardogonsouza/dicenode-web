import { plainText } from "@/utils/richDoc";

export interface PowerCost {
  amount: number | null;
  unit: "PE" | "PD";
  written?: string;
}

export type CostChoice = { kind: "any" } | { kind: "none" } | { kind: "max"; max: number };

export const COST_LIMITS = { min: 1, max: 10, start: 2 } as const;

const SPENDING = /\b(?:[Gg]ast|[Pp]ag|[Cc]ust)\w*[^.;:]{0,40}?\bP[ED]\b/g;
const FIXED = /(?:^|\s)\+?(\d+)\s*P[ED]$/;

function costIn(text: string): PowerCost | null {
  for (const [clause] of text.matchAll(SPENDING)) {
    const unit = clause.endsWith("PD") ? "PD" : "PE";
    const fixed = FIXED.exec(clause);
    if (fixed) {
      return { amount: Number(fixed[1]), unit };
    }
    if (!/\d/.test(clause)) {
      return { amount: null, unit };
    }
  }
  return null;
}

export function powerCost(texts: readonly string[], written = ""): PowerCost | null {
  const chosen = written.trim();
  if (/^\d+$/.test(chosen)) {
    return Number(chosen) > 0 ? { amount: Number(chosen), unit: "PE" } : null;
  }
  if (chosen) {
    return { amount: null, unit: "PE", written: chosen };
  }
  for (const text of texts) {
    const cost = costIn(plainText(text));
    if (cost) {
      return cost;
    }
  }
  return null;
}

export function costLabel(cost: PowerCost): string {
  if (cost.amount !== null) {
    return `${cost.amount} ${cost.unit}`;
  }
  return cost.written ?? `${cost.unit} variável`;
}

export function matchesCost(cost: PowerCost | null, choice: CostChoice): boolean {
  if (choice.kind === "any") {
    return true;
  }
  if (choice.kind === "none") {
    return cost === null;
  }
  return cost !== null && (cost.amount === null || cost.amount <= choice.max);
}

export function parseCostChoice(value: string | null): CostChoice {
  if (value === "sem") {
    return { kind: "none" };
  }
  if (value && /^\d+$/.test(value)) {
    const max = Math.min(COST_LIMITS.max, Math.max(COST_LIMITS.min, Number(value)));
    return { kind: "max", max };
  }
  return { kind: "any" };
}

export function costParam(choice: CostChoice): string | null {
  if (choice.kind === "none") {
    return "sem";
  }
  return choice.kind === "max" ? String(choice.max) : null;
}
