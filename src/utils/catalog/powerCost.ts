import { plainText } from "@/utils/richDoc";

export interface PowerCost {
  amount: number | null;
  unit: "PE" | "PD";
  written?: string;
}

export type CostChoice = { kind: "any" } | { kind: "none" } | { kind: "max"; max: number };

export const COST_LIMITS = { min: 1, max: 10, start: 2 } as const;

const VERB_COST = String.raw`(?<!sem (?:pagar o )?)\b(?:gast|pag|cust)\w*:?[^.;:]{0,40}?\bP[ED]\b`;
const ACTION_COST = String.raw`\b(?:re)?aç(?:ão|ões)\b[^.;:,]{0,30}? e \d+\s*P[ED]\b`;
const LEADING_COST = String.raw`(?<![^\n])\(?\d+\s*P[ED]\b(?! tempor)`;
const SPENDING = new RegExp([VERB_COST, ACTION_COST, LEADING_COST].join("|"), "gi");
const PER_TARGET = /^ por (?:alvo|aliado|pessoa|ser)\b/i;
const FIXED = /(?:^|[\s:(])\+?(\d+)\s*P[ED]$/i;
const WRITTEN_AMOUNT = /^(\d+)(?:\s*P[ED])?$/i;

function costIn(text: string): PowerCost | null {
  for (const { 0: clause, index } of text.matchAll(SPENDING)) {
    const unit = clause.toUpperCase().endsWith("PD") ? "PD" : "PE";
    const fixed = FIXED.exec(clause);
    if (fixed) {
      const [each] = PER_TARGET.exec(text.slice(index + clause.length)) ?? [];
      return each
        ? { amount: null, unit, written: `${fixed[1]} ${unit}${each}` }
        : { amount: Number(fixed[1]), unit };
    }
    if (!/\d/.test(clause)) {
      return { amount: null, unit };
    }
  }
  return null;
}

export function powerCost(texts: readonly string[], written = ""): PowerCost | null {
  const chosen = written.trim();
  const [, typed] = WRITTEN_AMOUNT.exec(chosen) ?? [];
  if (typed) {
    return Number(typed) > 0 ? { amount: Number(typed), unit: "PE" } : null;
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
