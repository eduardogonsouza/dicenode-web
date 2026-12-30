import { z } from "zod";
import { ATTRIBUTE_KEYS, skills } from "@/utils/ordem/skills";
import { createId } from "@/utils/id";
import {
  asObject,
  flag,
  freeText,
  list,
  looseInteger,
  looseNumber,
  optionalText,
  requiredText,
  text,
  withDefaults,
} from "@/utils/schema";
import type { CharacterData, ItemKind, NormalizedCharacter } from "@/types/character";
import { archiveVariantList, legacyAssetIds } from "@/utils/tabletop/model/tokenVariants";

const CHARACTER_DATA_VERSION = 1;

export const MIN_ATTRIBUTE = 0;
export const MAX_ATTRIBUTE = 10;
export const MIN_NEX = 5;
export const MAX_NEX = 99;
export const MIN_ITEM_SLOTS = -10;
export const MAX_BOOST = 18;
const MAX_SHEET_ENTRIES = 500;
const STORY_LIMIT = 100_000;
const DESCRIPTION_LIMIT = 40_000;
const DETAIL_LIMIT = 300;

const KNOWN_SKILLS = new Set(skills.map((skill) => skill.key));

const attribute = looseInteger(1, MIN_ATTRIBUTE, MAX_ATTRIBUTE);
const vital = looseInteger(0, 0, 9_999);
const vitalBonus = looseInteger(0, -999, 999);
const funds = looseInteger(0, 0, 999_999);

const imageOf = (imageAssetId: string | null) => (imageAssetId ? { imageAssetId } : {});

const contentRef = z
  .object({
    id: requiredText(80),
    label: text("", 160),
    description: freeText(DESCRIPTION_LIMIT),
    cost: text("", 60),
    imageAssetId: optionalText,
  })
  .transform(({ id, label, description, cost, imageAssetId }) => ({
    id,
    label: label || id,
    ...(description ? { description } : {}),
    ...(cost ? { cost } : {}),
    ...imageOf(imageAssetId),
  }));

const omitEmpty = <T extends Record<string, unknown>>(entry: T) =>
  Object.fromEntries(
    Object.entries(entry).filter(([, value]) => value !== "" && value !== 0 && value !== null),
  ) as Partial<T>;

const ritualRef = z
  .object({
    id: requiredText(80),
    label: text("", 160),
    description: freeText(DESCRIPTION_LIMIT),
    circle: looseInteger(0, 0, 4),
    execution: text("", DETAIL_LIMIT),
    range: text("", DETAIL_LIMIT),
    area: text("", DETAIL_LIMIT),
    target: text("", DETAIL_LIMIT),
    duration: text("", DETAIL_LIMIT),
    resistance: text("", DETAIL_LIMIT),
    dice: text("", DETAIL_LIMIT),
    diceDiscente: text("", DETAIL_LIMIT),
    diceTrue: text("", DETAIL_LIMIT),
    symbol: text("", DETAIL_LIMIT),
    imageAssetId: optionalText,
  })
  .transform(({ id, label, imageAssetId, ...details }) => ({
    id,
    label: label || id,
    ...omitEmpty(details),
    ...imageOf(imageAssetId),
  }));

const attackBoost = z.object({
  name: requiredText(160),
  threat: looseInteger(0, -MAX_BOOST, MAX_BOOST),
  multiplier: looseInteger(0, -MAX_BOOST, MAX_BOOST),
  bonus: looseInteger(0, -99, 99),
  damage: text("", DETAIL_LIMIT),
  once: z.boolean().optional().catch(undefined),
});

const sheetAttack = z
  .object({
    id: optionalText,
    name: text(""),
    bonus: looseInteger(0, -99, 99),
    damage: text("", DETAIL_LIMIT),
    notes: freeText(DESCRIPTION_LIMIT),
    critical: looseInteger(20, 2, 20),
    multiplier: looseInteger(2, 1, 10),
    damageType: text("", DETAIL_LIMIT),
    range: text("", DETAIL_LIMIT),
    skill: text("", 30),
    damageAttribute: z.enum(ATTRIBUTE_KEYS).optional().catch(undefined),
    extraDamage: text("", DETAIL_LIMIT),
    imageAssetId: optionalText,
    boosts: list(attackBoost, 20),
  })
  .transform(({ id, imageAssetId, boosts, ...attack }) => ({
    ...attack,
    id: id ?? createId("atk"),
    ...imageOf(imageAssetId),
    ...(boosts.length > 0 ? { boosts } : {}),
  }));

const itemUpgrade = z.object({
  id: optionalText,
  name: requiredText(),
  description: freeText(DESCRIPTION_LIMIT),
});

const resistance = z.object({ type: requiredText(40), value: looseInteger(0, 0, 999) });

const skillPoints = z.object({
  trained: looseInteger(0, 0, 15),
  other: looseInteger(0, -99, 99),
});

const characterSkills = z
  .record(z.string(), z.unknown())
  .catch({})
  .transform((entries) =>
    Object.fromEntries(
      Object.entries(entries).flatMap(([key, value]) => {
        const parsed = skillPoints.safeParse(value);
        const used = parsed.success && (parsed.data.trained !== 0 || parsed.data.other !== 0);
        return KNOWN_SKILLS.has(key) && used ? [[key, parsed.data]] : [];
      }),
    ),
  );

const inventorySource = z
  .union([
    z.object({ kind: z.enum(["catalog", "campaign"]), id: requiredText(80) }),
    z.object({ kind: z.literal("free") }),
  ])
  .catch({ kind: "free" });

export const leastQuantity = (kind: ItemKind | undefined) => (kind === "municao" ? 0 : 1);

const inventoryItem = z
  .object({
    uid: text("", 60).transform((value) => value || createId("item")),
    source: inventorySource,
    name: requiredText(),
    slots: looseNumber(0, MIN_ITEM_SLOTS, 999),
    quantity: looseInteger(1, 0, 9_999),
    category: text("", 60),
    notes: freeText(DESCRIPTION_LIMIT),
    equipped: flag(false),
    kind: z.enum(["geral", "arma", "protecao", "municao", "amaldicoado"]).catch("geral"),
    defense: looseInteger(0, 0, 99),
    element: text("", 30),
    upgrades: list(itemUpgrade, 20),
    imageAssetId: optionalText,
  })
  .transform(({ imageAssetId, ...item }) => ({
    ...item,
    quantity: Math.max(leastQuantity(item.kind), item.quantity),
    ...imageOf(imageAssetId),
  }));

const characterData = z.object({
  identity: withDefaults(
    z.object({
      player: freeText(120),
      appearance: freeText(STORY_LIMIT),
      personality: freeText(STORY_LIMIT),
      background: freeText(STORY_LIMIT),
      objective: freeText(STORY_LIMIT),
      notes: freeText(STORY_LIMIT),
    }),
  ),
  attributes: withDefaults(
    z.object({ agi: attribute, for: attribute, int: attribute, pre: attribute, vig: attribute }),
  ),
  origin: contentRef.nullable().catch(null),
  klass: contentRef.nullable().catch(null),
  trail: contentRef.nullable().catch(null),
  progression: withDefaults(z.object({ nex: looseInteger(MIN_NEX, MIN_NEX, MAX_NEX) })),
  skills: characterSkills,
  skillAttributes: z
    .record(z.string(), z.unknown())
    .catch({})
    .transform(
      (entries) =>
        Object.fromEntries(
          Object.entries(entries).filter(
            ([key, value]) =>
              KNOWN_SKILLS.has(key) && (ATTRIBUTE_KEYS as readonly unknown[]).includes(value),
          ),
        ) as Partial<Record<string, (typeof ATTRIBUTE_KEYS)[number]>>,
    ),
  conditions: list(requiredText(80), 40),
  proficiencies: list(requiredText(40), 10),
  vitals: withDefaults(z.object({ pv: vital, pe: vital, san: vital, pd: vital })),
  vitalBonus: withDefaults(
    z.object({ pv: vitalBonus, pe: vitalBonus, san: vitalBonus, pd: vitalBonus }),
  ),
  tempVitals: withDefaults(z.object({ pv: vital, pe: vital, san: vital, pd: vital })),
  resource: z.enum(["pe-san", "pd"]).catch("pe-san"),
  powers: list(contentRef, MAX_SHEET_ENTRIES),
  rituals: list(ritualRef, MAX_SHEET_ENTRIES),
  defenses: withDefaults(
    z.object({ resistances: list(resistance, 30), bonus: looseInteger(0, -99, 99) }),
  ),
  tokenAssetId: optionalText,
  tokenVariantAssetIds: legacyAssetIds,
  tokenVariants: archiveVariantList,
  inventory: withDefaults(
    z.object({
      credit: funds,
      prestige: funds,
      rank: optionalText,
      items: list(inventoryItem, MAX_SHEET_ENTRIES),
    }),
  ),
  attacks: list(sheetAttack, MAX_SHEET_ENTRIES),
  unknownRefs: list(requiredText(80), MAX_SHEET_ENTRIES),
});

export const wizardProgressSchema = z.object({
  draft: z.object({
    name: freeText(120),
    attributes: characterData.shape.attributes,
    originId: z.string().nullable().catch(null),
    classId: z.string().nullable().catch(null),
    choices: z.record(z.string(), z.array(z.string())).catch({}),
    identity: characterData.shape.identity,
    imageAssetId: z.string().nullable().catch(null),
  }),
  step: z.number().int().min(0).max(4).catch(0),
  campaignId: z.string().catch(""),
});

export function emptyCharacterData(): CharacterData {
  return { v: CHARACTER_DATA_VERSION, ...characterData.parse({}) };
}

export function normalizeCharacter(raw: unknown): NormalizedCharacter {
  const source = asObject(raw);
  const version = looseNumber(1, 1, Number.MAX_SAFE_INTEGER)
    .transform(Math.floor)
    .parse("v" in source ? source.v : 1);
  if (version > CHARACTER_DATA_VERSION) {
    return { data: { ...emptyCharacterData(), v: version }, readOnly: true };
  }
  return { data: { v: CHARACTER_DATA_VERSION, ...characterData.parse(source) }, readOnly: false };
}
