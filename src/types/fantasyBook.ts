import type { z } from "zod";
import type {
  bookBackgroundSchema,
  bookClassSchema,
  bookFeatSchema,
  bookItemSchema,
  bookSpeciesSchema,
  bookSpellSchema,
  bookWeaponSchema,
} from "@/utils/systems/fantasy/book";
import type { bookMonsterSchema } from "@/utils/systems/fantasy/monsters";

export interface BookEntry<T> {
  id: string;
  slug: string;
  name: string;
  data: T;
}

export interface BookChange {
  label: string;
  value: string;
}

export type BookClass = z.output<typeof bookClassSchema>;
export type BookFeature = BookClass["features"][number];
export type BookUses = NonNullable<BookFeature["uses"]>;
export type BookSpecies = z.output<typeof bookSpeciesSchema>;
export type BookBackground = z.output<typeof bookBackgroundSchema>;
export type BookSpell = z.output<typeof bookSpellSchema>;
export type BookFeat = z.output<typeof bookFeatSchema>;
export type BookWeapon = z.output<typeof bookWeaponSchema>;
export type BookItem = z.output<typeof bookItemSchema>;
export type BookMonster = z.output<typeof bookMonsterSchema>;
export type MonsterAction = BookMonster["actions"][number];
export type MonsterDamage = MonsterAction["damage"][number];
