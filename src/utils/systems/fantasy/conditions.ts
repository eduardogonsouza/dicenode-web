import type { Ability, D20Roll, Stance } from "@/types/fantasy";
import { formatModifier } from "@/utils/dice/dice";
import { readCondition, sameCondition } from "../conditionEffect";
import { FANTASY_CONDITIONS } from "./labels";

interface Hindrance {
  name: string;
  rolls: readonly D20Roll[];
  saves: readonly Ability[];
  summary: string;
}

const HINDRANCES: readonly Hindrance[] = [
  {
    name: "Envenenado",
    rolls: ["attack", "check"],
    saves: [],
    summary: "desvantagem em ataque e teste de atributo",
  },
  { name: "Cego", rolls: ["attack"], saves: [], summary: "desvantagem em ataque" },
  { name: "Caído", rolls: ["attack"], saves: [], summary: "desvantagem em ataque" },
  {
    name: "Contido",
    rolls: ["attack"],
    saves: ["des"],
    summary: "desvantagem em ataque e na resistência de Destreza",
  },
];

const EXHAUSTION = "Exaustão";
const MAX_EXHAUSTION = 6;
const LOST_PER_LEVEL = 2;

export const SHEET_CONDITIONS: readonly string[] = FANTASY_CONDITIONS.flatMap((name) =>
  name === EXHAUSTION
    ? [name, ...Array.from({ length: MAX_EXHAUSTION - 1 }, (_, index) => `${name} ${index + 2}`)]
    : [name],
);

const hindranceOf = (condition: string) =>
  HINDRANCES.find(({ name }) => sameCondition(name, condition));

function exhaustionLoss(condition: string): number {
  const { name, level } = readCondition(condition);
  return sameCondition(name, EXHAUSTION)
    ? LOST_PER_LEVEL * Math.min(MAX_EXHAUSTION, level ?? 1)
    : 0;
}

export function mixStances(chosen: Stance, imposed: Stance): Stance {
  if (chosen === imposed || imposed === "normal") return chosen;
  return chosen === "normal" ? imposed : "normal";
}

export function conditionSummary(condition: string): string | null {
  const loss = exhaustionLoss(condition);
  return loss > 0
    ? `${formatModifier(-loss)} em todo teste com d20`
    : (hindranceOf(condition)?.summary ?? null);
}

export function fantasyConditionRoll(
  conditions: readonly string[],
  roll: D20Roll,
  ability: Ability | null,
): { stance: Stance; modifier: number; reasons: string[] } {
  const hindering = conditions.filter((condition) => {
    const hindrance = hindranceOf(condition);
    return roll === "save"
      ? ability !== null && hindrance?.saves.includes(ability)
      : hindrance?.rolls.includes(roll);
  });
  const loss = Math.max(0, ...conditions.map(exhaustionLoss));
  const worst = conditions.find((condition) => loss > 0 && exhaustionLoss(condition) === loss);
  return {
    stance: hindering.length > 0 ? "disadvantage" : "normal",
    modifier: loss > 0 ? -loss : 0,
    reasons: [
      ...hindering.map((condition) => `${condition}: desvantagem`),
      ...(worst ? [`${worst}: ${formatModifier(-loss)}`] : []),
    ],
  };
}
