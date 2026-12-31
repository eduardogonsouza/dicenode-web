import type { z } from "zod";
import type {
  bookBackgroundSchema,
  bookClassSchema,
  bookFeatSchema,
  bookSpeciesSchema,
  bookSpellSchema,
} from "@/utils/systems/fantasy/book";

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
