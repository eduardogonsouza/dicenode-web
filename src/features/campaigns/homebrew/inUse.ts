import { normalizeCharacter } from "@/features/character/normalize";
import type { CharacterRecord } from "@/types/characters";
import type { CatalogEntry } from "@/types/ordem";

const SHEET_FIELD = { class: "klass", origin: "origin", trail: "trail" } as const;

type HeldKind = keyof typeof SHEET_FIELD;

const isHeld = (kind: string): kind is HeldKind => kind in SHEET_FIELD;

export function agentsUsing(entry: CatalogEntry, records: readonly CharacterRecord[]): string[] {
  if (!isHeld(entry.kind)) return [];
  const field = SHEET_FIELD[entry.kind];
  return records
    .filter((record) => normalizeCharacter(record.data).data[field]?.id === entry.slug)
    .map((record) => record.name);
}
