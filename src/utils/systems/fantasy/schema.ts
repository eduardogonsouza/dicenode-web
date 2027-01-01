import { z } from "zod";
import type { Ability, FantasySheet, FantasySkill, HitDie, Training } from "@/types/fantasy";
import { savedPlainText } from "@/utils/richDoc";
import { asObject, clamp, flag, freeText, list, looseInteger, requiredText } from "@/utils/schema";
import {
  blockSheetShape,
  DICE_LIMIT,
  ENTRY_NAME_LIMIT,
  ENTRY_TEXT_LIMIT,
  readVersioned,
  uniqueEntries,
  versionFor,
} from "../blockSheet";
import { defensesField } from "./defenses";
import { ABILITIES, FANTASY_SKILLS, HIT_DICE } from "./labels";

export const MAX_LEVEL = 20;
export const CIRCLES = 9;
export const MAX_SPELLS = 60;
const MAX_SPELL_ROLLS = 6;
export const MAX_FEATURES = 60;
export const MAX_ITEMS = 100;
export const MAX_ATTACKS = 20;
export const SCORE_RANGE = { min: 1, max: 30 };
export const SLOT_RANGE = { min: 0, max: 9 };
export const USES_RANGE = { min: 0, max: 99 };
export const BONUS_RANGE = { min: -30, max: 30 };
export const FACT_LIMIT = 60;
const COIN_LIMIT = 999_999;

const keysOf = <K extends string>(record: Record<K, unknown>) => Object.keys(record) as K[];

export const ABILITY_KEYS = keysOf(ABILITIES);
export const SKILL_KEYS = keysOf(FANTASY_SKILLS);

export function eachOf<K extends string, V>(keys: readonly K[], value: z.ZodType<V>) {
  return z
    .unknown()
    .optional()
    .transform((raw) => {
      const given = asObject(raw);
      return Object.fromEntries(
        keys.map((key) => [key, value.parse((given as Record<string, unknown>)[key])]),
      ) as Record<K, V>;
    });
}

const ranged = (fallback: number, { min, max }: { min: number; max: number }) =>
  looseInteger(fallback, min, max);
const entryId = requiredText(40);
const entryName = requiredText(ENTRY_NAME_LIMIT);
const entryText = z
  .string()
  .catch("")
  .transform((value) => savedPlainText(value).slice(0, ENTRY_TEXT_LIMIT));
const fact = freeText(FACT_LIMIT);

const spendable = (raw: unknown, range: { min: number; max: number }) => {
  const given = asObject(raw) as Record<string, unknown>;
  const max = ranged(0, range).parse(given.max);
  return { max, spent: looseInteger(0, 0, max).parse(given.spent) };
};

const slots = z
  .unknown()
  .optional()
  .transform((raw) => {
    const given: unknown[] = Array.isArray(raw) ? raw : [];
    return Array.from({ length: CIRCLES }, (_, index) => spendable(given[index], SLOT_RANGE));
  });

const uses = z
  .unknown()
  .optional()
  .transform((raw) => {
    const read = spendable(raw, USES_RANGE);
    if (read.max === 0) return null;
    const { reset } = asObject(raw) as Record<string, unknown>;
    return { ...read, reset: reset === "short" ? ("short" as const) : ("long" as const) };
  });

const fantasySheet = z
  .object({
    ...blockSheetShape,
    klass: fact,
    species: fact,
    background: fact,
    level: ranged(1, { min: 1, max: MAX_LEVEL }),
    abilities: eachOf<Ability, number>(ABILITY_KEYS, ranged(10, SCORE_RANGE)),
    saves: eachOf<Ability, boolean>(ABILITY_KEYS, flag(false)),
    skills: eachOf<FantasySkill, Training>(
      SKILL_KEYS,
      looseInteger(0, 0, 2).transform((value) => value as Training),
    ),
    armorClass: looseInteger(10, 0, 99),
    speed: fact,
    initiativeBonus: ranged(0, BONUS_RANGE),
    hitDice: z
      .unknown()
      .optional()
      .transform((raw) => {
        const given = asObject(raw) as Record<string, unknown>;
        const size = HIT_DICE.find((die) => die === given.size) ?? 8;
        return { size: size as HitDie, spent: looseInteger(0, 0, MAX_LEVEL).parse(given.spent) };
      }),
    deathSaves: eachOf<"passed" | "failed", number>(["passed", "failed"], looseInteger(0, 0, 3)),
    inspiration: flag(false),
    attacks: uniqueEntries(
      z.object({
        id: entryId,
        name: entryName,
        bonus: ranged(0, BONUS_RANGE),
        damage: freeText(DICE_LIMIT),
        damageType: fact,
      }),
      MAX_ATTACKS,
    ),
    spellAbility: z.enum(ABILITY_KEYS).nullable().catch(null),
    slotReset: z.enum(["short", "long"]).catch("long"),
    slots,
    spells: uniqueEntries(
      z.object({
        id: entryId,
        name: entryName,
        level: looseInteger(0, 0, CIRCLES),
        prepared: flag(false),
        text: entryText,
        rolls: list(
          z.object({
            name: entryName,
            dice: requiredText(DICE_LIMIT),
            higher: freeText(DICE_LIMIT),
            ability: flag(false),
          }),
          MAX_SPELL_ROLLS,
        ),
      }),
      MAX_SPELLS,
    ),
    features: uniqueEntries(
      z.object({ id: entryId, name: entryName, text: entryText, uses }),
      MAX_FEATURES,
    ),
    items: uniqueEntries(
      z.object({
        id: entryId,
        name: entryName,
        quantity: looseInteger(1, 0, 9_999),
        text: entryText,
      }),
      MAX_ITEMS,
    ),
    defenses: defensesField,
    coins: eachOf<"pc" | "pp" | "pe" | "po" | "pl", number>(
      ["pc", "pp", "pe", "po", "pl"],
      looseInteger(0, 0, COIN_LIMIT),
    ),
  })
  .transform((sheet) => ({
    ...sheet,
    bars: [lifeBar(sheet.bars.find(({ id }) => id === LIFE)?.max ?? 10)],
    hitDice: { ...sheet.hitDice, spent: clamp(sheet.hitDice.spent, 0, sheet.level) },
  }));

export const LIFE = "pv";

export const lifeBar = (max: number) => ({ id: LIFE, name: "Pontos de vida", max });

export const fantasyVersion = ({ defenses }: Pick<FantasySheet, "defenses">) =>
  versionFor(Object.values(defenses), 3);

export function normalizeFantasySheet(raw: unknown): { data: FantasySheet; readOnly: boolean } {
  return readVersioned(fantasySheet, raw, fantasyVersion);
}

export function newFantasySheet(): FantasySheet {
  return normalizeFantasySheet({ vitals: { [LIFE]: 10 }, speed: "9 m" }).data;
}
