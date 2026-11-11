import { z } from "zod";
import { readAttacks } from "@/features/bestiary/attacks";
import { skills } from "@/features/ordem/skills";
import { createId } from "@/lib/id";
import {
  asObject,
  flag,
  freeText,
  list,
  looseInteger,
  looseNumber,
  requiredText,
  text,
  withDefaults,
} from "@/lib/schema";
import type { CharacterData, NormalizedCharacter } from "@/types/character";

export const CHARACTER_DATA_VERSION = 1;

export const MIN_ATTRIBUTE = 0;
export const MAX_ATTRIBUTE = 10;
export const MIN_NEX = 5;
export const MAX_NEX = 99;
export const MAX_INVENTORY_ITEMS = 200;
export const MAX_CONTENT_REFS = 100;

const KNOWN_SKILLS = new Set(skills.map((skill) => skill.key));

const attribute = looseInteger(1, MIN_ATTRIBUTE, MAX_ATTRIBUTE);
const vital = looseInteger(0, 0, 9_999);
const funds = looseInteger(0, 0, 999_999);

const contentRef = z
  .object({ id: requiredText(80), label: text("", 160) })
  .transform(({ id, label }) => ({ id, label: label || id }));

const skillPoints = z.object({
  trained: looseInteger(0, 0, 15),
  other: looseInteger(0, -20, 40),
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

const inventoryItem = z.object({
  uid: text("", 60).transform((value) => value || createId("item")),
  source: inventorySource,
  name: requiredText(),
  slots: looseNumber(0, 0, 999),
  quantity: looseInteger(1, 1, 9_999),
  category: text("", 60),
  notes: freeText(2_000),
  equipped: flag(false),
});

const characterData = z.object({
  identity: withDefaults(
    z.object({
      player: freeText(120),
      appearance: freeText(4_000),
      personality: freeText(4_000),
      background: freeText(4_000),
      objective: freeText(4_000),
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
  vitals: withDefaults(z.object({ pv: vital, pe: vital, san: vital, pd: vital })),
  resource: z.enum(["pe-san", "pd"]).catch("pe-san"),
  powers: list(contentRef, MAX_CONTENT_REFS),
  rituals: list(contentRef, MAX_CONTENT_REFS),
  inventory: withDefaults(
    z.object({
      credit: funds,
      prestige: funds,
      items: list(inventoryItem, MAX_INVENTORY_ITEMS),
    }),
  ),
  attacks: z
    .unknown()
    .optional()
    .transform((attacks) => readAttacks({ attacks })),
  unknownRefs: list(requiredText(80), MAX_CONTENT_REFS),
});

export const wizardProgressSchema = z.object({
  draft: z.object({
    name: freeText(120),
    attributes: characterData.shape.attributes,
    originId: z.string().nullable().catch(null),
    classId: z.string().nullable().catch(null),
    choices: z.record(z.string(), z.array(z.string())).catch({}),
    identity: characterData.shape.identity,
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
