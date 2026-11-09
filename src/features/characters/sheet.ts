import { parseDiceExpression, formatExpression } from "@/features/dice/dice";
import { MAX_NEX, MIN_NEX } from "@/features/character/normalize";
import { classVitals, patenteForPrestige, TRAINED_BONUS } from "@/features/ordem/rules";
import { attributes, skills } from "@/features/ordem/skills";
import { clamp } from "@/lib/schema";
import type { CreatureAttack } from "@/types/bestiary";
import type { CharacterData, CharacterVitals } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { AttributeKey, OrdemCatalog, PatenteDef, SkillSpec } from "@/types/ordem";

export type VitalKey = keyof CharacterVitals;

export const VITALS: readonly { key: VitalKey; label: string; name: string }[] = [
  { key: "pv", label: "PV", name: "Pontos de vida" },
  { key: "pe", label: "PE", name: "Pontos de esforço" },
  { key: "san", label: "SAN", name: "Sanidade" },
  { key: "pd", label: "PD", name: "Pontos de determinação" },
];

export const TRAINING_LEVELS = [0, TRAINED_BONUS, TRAINED_BONUS * 2, TRAINED_BONUS * 3] as const;

const MAX_VITAL = 9_999;
const BASE_DEFENSE = 10;

export function shownVitals(data: CharacterData): VitalKey[] {
  return data.resource === "pd" ? ["pv", "pd"] : ["pv", "pe", "san"];
}

export function maxVitals(data: CharacterData, catalog: OrdemCatalog): CharacterVitals | null {
  const klass = catalog.findClass(data.klass?.id);
  if (!klass) {
    return null;
  }
  const totals = classVitals(klass, data.attributes, data.progression.nex, catalog.nexLevels);
  return { pv: totals.pv, pe: totals.pe, san: totals.san, pd: totals.pd ?? 0 };
}

export function adjustVital(
  data: CharacterData,
  key: VitalKey,
  delta: number,
  max: number | null,
): CharacterData {
  const next = clamp(data.vitals[key] + delta, 0, max ?? MAX_VITAL);
  return next === data.vitals[key] ? data : { ...data, vitals: { ...data.vitals, [key]: next } };
}

export function setAttribute(data: CharacterData, key: AttributeKey, value: number): CharacterData {
  return { ...data, attributes: { ...data.attributes, [key]: clamp(Math.round(value), 0, 10) } };
}

export function setNex(data: CharacterData, nex: number): CharacterData {
  return { ...data, progression: { nex: clamp(Math.round(nex), MIN_NEX, MAX_NEX) } };
}

export function setTraining(data: CharacterData, skill: string, trained: number): CharacterData {
  const current = data.skills[skill] ?? { trained: 0, other: 0 };
  const entry = { ...current, trained };
  const rest = Object.fromEntries(Object.entries(data.skills).filter(([key]) => key !== skill));
  return {
    ...data,
    skills: entry.trained === 0 && entry.other === 0 ? rest : { ...rest, [skill]: entry },
  };
}

export function setSkillBonus(data: CharacterData, skill: string, other: number): CharacterData {
  const current = data.skills[skill] ?? { trained: 0, other: 0 };
  const entry = { ...current, other: clamp(Math.round(other), -20, 40) };
  const rest = Object.fromEntries(Object.entries(data.skills).filter(([key]) => key !== skill));
  return {
    ...data,
    skills: entry.trained === 0 && entry.other === 0 ? rest : { ...rest, [skill]: entry },
  };
}

export function attributeOf(skill: SkillSpec): AttributeKey {
  return attributes.find((entry) => entry.short === skill.attribute)?.key ?? "agi";
}

export function skillBonus(data: CharacterData, skill: SkillSpec): number {
  const entry = data.skills[skill.key];
  return entry ? entry.trained + entry.other : 0;
}

export function skillTest(data: CharacterData, skill: SkillSpec): RollRequest {
  const dice = data.attributes[attributeOf(skill)];
  return {
    sides: 20,
    count: dice > 0 ? dice : 2,
    modifier: skillBonus(data, skill),
    mode: dice > 0 ? "keep-highest" : "keep-lowest",
    label: skill.label,
  };
}

export function attackTest(attack: CreatureAttack): RollRequest {
  return { sides: 20, count: 1, modifier: attack.bonus, mode: "keep-highest", label: attack.name };
}

export function damageRoll(attack: CreatureAttack): RollRequest | null {
  const expression = parseDiceExpression(attack.damage);
  return expression
    ? { ...expression, mode: "sum", label: `${attack.name} · ${formatExpression(expression)}` }
    : null;
}

export function defense(data: CharacterData): number {
  return BASE_DEFENSE + data.attributes.agi;
}

export function patente(data: CharacterData, catalog: OrdemCatalog): PatenteDef | null {
  return patenteForPrestige(catalog.patentes, data.inventory.prestige);
}

export function trainedSkills(data: CharacterData): SkillSpec[] {
  return skills.filter((skill) => (data.skills[skill.key]?.trained ?? 0) > 0);
}

export function inventoryLoad(data: CharacterData): number {
  return data.inventory.items.reduce((total, item) => total + item.slots * item.quantity, 0);
}

export function carryLimit(data: CharacterData): number {
  return data.attributes.for > 0 ? data.attributes.for * 5 : 2;
}
