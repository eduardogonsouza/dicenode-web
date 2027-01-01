import type { SurvivalSkill } from "@/types/survival";
import { sameCondition } from "../conditionEffect";

const ONE_DIE_LESS: readonly { name: string; skills: readonly SurvivalSkill[] | "all" }[] = [
  { name: "Doente", skills: "all" },
  { name: "Encharcado", skills: ["furtividade", "movimento"] },
];

export function survivalConditionRoll(
  conditions: readonly string[],
  skill: SurvivalSkill,
): { adjust: number; reasons: string[] } {
  const hindering = conditions.filter((condition) =>
    ONE_DIE_LESS.some(
      ({ name, skills }) =>
        sameCondition(name, condition) && (skills === "all" || skills.includes(skill)),
    ),
  );
  return {
    adjust: hindering.length > 0 ? -hindering.length : 0,
    reasons: hindering.map((condition) => `${condition}: um dado a menos`),
  };
}
