import { resolveAttacks } from "@/utils/archive/creatureData";
import { attributes } from "@/utils/ordem/skills";
import type { CreatureAttack } from "@/types/archive";
import type { RollRequest } from "@/types/dice";
import type { SkillSpec } from "@/types/ordem";
import { readNumber, readText } from "./entries";

type CreatureData = Record<string, unknown>;

export function skillIsActive(data: CreatureData, skill: SkillSpec) {
  return data[`sk_${skill.key}`] === true || skillBonus(data, skill) !== 0;
}

function skillBonus(data: CreatureData, skill: SkillSpec) {
  return (
    (readNumber(data, `sk_${skill.key}_treino`) ?? 0) +
    (readNumber(data, `sk_${skill.key}_outros`) ?? 0)
  );
}

export function creatureAttributeTest(dice: number, label: string, modifier = 0): RollRequest {
  return {
    sides: 20,
    count: dice > 0 ? dice : 2,
    mode: dice > 0 ? "keep-highest" : "keep-lowest",
    modifier,
    label,
  };
}

export function creatureSkillTest(data: CreatureData, skill: SkillSpec): RollRequest {
  const attribute = attributes.find((entry) => entry.short === skill.attribute);
  const dice = attribute ? (readNumber(data, attribute.key) ?? 1) : 1;
  return creatureAttributeTest(dice, skill.label, skillBonus(data, skill));
}

export function creatureAttacks(data: CreatureData): CreatureAttack[] {
  return resolveAttacks(data, readText(data, "acoes")).attacks;
}
