import type { AttackPlan, RollRequest, RollResult } from "@/types/dice";
import { formatModifier } from "./dice";

const MAX_LABEL = 120;

function withNote(label: string, bonus: number) {
  const note = `momento ${formatModifier(bonus)}`;
  return label ? `${label.slice(0, MAX_LABEL - note.length - 3)} · ${note}` : note;
}

export const isTest = (request: RollRequest) => !request.mode || request.mode.startsWith("keep");

export function withMomentBonus(request: RollRequest, bonus: number): RollRequest {
  if (bonus === 0 || !isTest(request)) {
    return request;
  }
  return {
    ...request,
    modifier: (request.modifier ?? 0) + bonus,
    label: withNote(request.label ?? "", bonus),
  };
}

export function resultWithMomentBonus(result: RollResult, bonus: number): RollResult {
  return bonus === 0
    ? result
    : {
        ...result,
        modifier: result.modifier + bonus,
        total: result.total + bonus,
        label: withNote(result.label ?? "", bonus),
      };
}

export function planWithMomentBonus(plan: AttackPlan, bonus: number): AttackPlan {
  return bonus === 0
    ? plan
    : { ...plan, title: withNote(plan.title, bonus), test: withMomentBonus(plan.test, bonus) };
}
