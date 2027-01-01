import type { FreeSheet } from "@/types/freeSheet";
import type { CatalogEntry } from "@/types/ordem";
import type { Received } from "@/types/sheetReceive";
import { brewOf } from "@/utils/campaigns/homebrew/brews";
import { fittedText, writtenRolls, writtenText } from "@/utils/campaigns/homebrew/brews/fields";
import { CATALOGS } from "@/utils/catalog/systems";
import { createId } from "@/utils/id";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";
import { accepted, CONDITION_KINDS, fullOf, receiveCondition } from "../received";
import type { SystemSlug } from "../systems";
import { MAX_ITEM_ROLLS, MAX_ITEMS } from "./schema";

function catalogText(entry: CatalogEntry, system: SystemSlug): string {
  const catalog = buildOrdemCatalog([entry]);
  const { facts, kinds } = CATALOGS[system];
  const spec = kinds(true).find(({ kind }) => kind === entry.kind);
  const lines = [
    ...facts(entry, catalog)
      .filter(([, value]) => value)
      .map(([label, value]) => `${label}: ${value}`),
    ...(spec?.texts?.(entry, catalog) ?? []),
  ];
  return fittedText(lines.filter(Boolean).join("\n"));
}

export function receiveFree(
  sheet: FreeSheet,
  entry: CatalogEntry,
  system: SystemSlug,
): Received<FreeSheet> {
  if (CONDITION_KINDS.includes(entry.kind)) return receiveCondition(sheet, entry.name);
  if (sheet.items.length >= MAX_ITEMS) return fullOf(`${MAX_ITEMS} itens`);
  const brew = brewOf(system, entry.kind);
  const described = brew && brew.fields.length > 0 ? brew : null;
  const item = {
    id: createId("item"),
    name: entry.name,
    quantity: 1,
    text: described ? writtenText(described, entry) : catalogText(entry, system),
    rolls: described ? writtenRolls(described, entry).slice(0, MAX_ITEM_ROLLS) : [],
  };
  return accepted({ ...sheet, items: [...sheet.items, item] });
}
