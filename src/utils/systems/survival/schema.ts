import { z } from "zod";
import type {
  SurvivalAttribute,
  SurvivalLabel,
  SurvivalSheet,
  SurvivalSkill,
} from "@/types/survival";
import { flag, freeText, looseInteger, requiredText } from "@/utils/schema";
import {
  blockSheetShape,
  ENTRY_NAME_LIMIT,
  ENTRY_TEXT_LIMIT,
  NAME_LIMIT,
  readVersioned,
  uniqueEntries,
  versionFor,
} from "../blockSheet";
import { ARCHETYPES, BAR_LABELS, SURVIVAL_ATTRIBUTES, SURVIVAL_SKILLS } from "./texts";

export const ATTRIBUTE_RANGE = { min: 1, max: 5 };
export const SKILL_RANGE = { min: 0, max: 5 };
export const LEVEL_RANGE = { min: 0, max: 6 };
export const BONUS_RANGE = { min: 0, max: 3 };
export const DAMAGE_RANGE = { min: 1, max: 20 };
export const MAX_TENSION = 7;
export const MAX_BONDS = 6;
export const MAX_SUPPLIES = 20;
export const MAX_WEAPONS = 20;
export const MAX_TALENTS = 60;
export const MAX_GEAR = 60;
export const QUANTITY_RANGE = { min: 0, max: 999 };
export const BOND_TEXT_LIMIT = 200;
const LIFE_OVER_STRENGTH = 3;

const keysOf = <K extends string>(record: Record<K, string>) => Object.keys(record) as K[];

export const ATTRIBUTE_KEYS = keysOf(SURVIVAL_ATTRIBUTES);
export const SKILL_KEYS = keysOf(SURVIVAL_SKILLS);
export const LABELS: Record<SurvivalLabel, string> = {
  ...SURVIVAL_ATTRIBUTES,
  ...SURVIVAL_SKILLS,
  ...BAR_LABELS,
};

export function scores<K extends string>(
  keys: readonly K[],
  fallback: number,
  min: number,
  max: number,
) {
  const score = looseInteger(fallback, min, max);
  return z
    .record(z.string(), z.unknown())
    .catch({})
    .transform(
      (given) =>
        Object.fromEntries(keys.map((key) => [key, score.parse(given[key])])) as Record<K, number>,
    );
}

const entryId = requiredText(NAME_LIMIT);
const entryName = requiredText(NAME_LIMIT);
const bookName = requiredText(ENTRY_NAME_LIMIT);
const entryText = freeText(ENTRY_TEXT_LIMIT);

const labels = z
  .record(z.string(), z.unknown())
  .catch({})
  .transform((given) => {
    const read = keysOf(LABELS).flatMap((key) => {
      const name = entryName.safeParse(given[key]);
      return name.success && name.data !== LABELS[key] ? [[key, name.data] as const] : [];
    });
    return Object.fromEntries(read) as Partial<Record<SurvivalLabel, string>>;
  });

export const bondsField = uniqueEntries(
  z.object({
    id: entryId,
    name: entryName,
    text: freeText(BOND_TEXT_LIMIT),
    used: flag(false),
  }),
  MAX_BONDS,
);

export const suppliesField = uniqueEntries(
  z.object({
    id: entryId,
    name: entryName,
    level: looseInteger(0, LEVEL_RANGE.min, LEVEL_RANGE.max),
  }),
  MAX_SUPPLIES,
);

const survivalSheet = z
  .object({
    ...blockSheetShape,
    archetype: z.enum(["", ...ARCHETYPES.map(({ value }) => value)]).catch(""),
    attributes: scores<SurvivalAttribute>(
      ATTRIBUTE_KEYS,
      2,
      ATTRIBUTE_RANGE.min,
      ATTRIBUTE_RANGE.max,
    ),
    skills: scores<SurvivalSkill>(SKILL_KEYS, 0, SKILL_RANGE.min, SKILL_RANGE.max),
    bonds: bondsField,
    supplies: suppliesField,
    weapons: uniqueEntries(
      z.object({
        id: entryId,
        name: bookName,
        skill: z.enum(SKILL_KEYS).catch("briga"),
        bonus: looseInteger(0, BONUS_RANGE.min, BONUS_RANGE.max),
        damage: looseInteger(1, DAMAGE_RANGE.min, DAMAGE_RANGE.max),
        range: freeText(NAME_LIMIT),
        text: entryText,
      }),
      MAX_WEAPONS,
    ),
    talents: uniqueEntries(z.object({ id: entryId, name: bookName, text: entryText }), MAX_TALENTS),
    gear: uniqueEntries(
      z.object({
        id: entryId,
        name: bookName,
        skill: z.enum(SKILL_KEYS).nullable().catch(null),
        bonus: looseInteger(0, BONUS_RANGE.min, BONUS_RANGE.max),
        quantity: looseInteger(1, QUANTITY_RANGE.min, QUANTITY_RANGE.max),
        text: entryText,
      }),
      MAX_GEAR,
    ),
    labels,
  })
  .transform((sheet) => ({
    ...sheet,
    bars: survivalBars(sheet),
    vitals: { ...sheet.vitals, tensao: sheet.vitals.tensao ?? 0 },
  }));

export function survivalBars({ attributes, labels }: Pick<SurvivalSheet, "attributes" | "labels">) {
  return [
    {
      id: "vida",
      name: labels.vida ?? LABELS.vida,
      max: attributes.forca + LIFE_OVER_STRENGTH,
    },
    { id: "tensao", name: labels.tensao ?? LABELS.tensao, max: MAX_TENSION },
  ];
}

export const survivalVersion = ({
  talents,
  gear,
  weapons,
}: Pick<SurvivalSheet, "talents" | "gear" | "weapons">) =>
  versionFor([talents, gear, weapons.filter(({ range, text }) => range || text)]);

export function normalizeSurvivalSheet(raw: unknown): { data: SurvivalSheet; readOnly: boolean } {
  return readVersioned(survivalSheet, raw, survivalVersion);
}

export function newSurvivalSheet(): SurvivalSheet {
  return normalizeSurvivalSheet({
    vitals: { vida: 2 + LIFE_OVER_STRENGTH, tensao: 0 },
    supplies: ["Comida", "Água", "Munição"].map((name, index) => ({
      id: `suprimento-${index + 1}`,
      name,
      level: 3,
    })),
  }).data;
}
