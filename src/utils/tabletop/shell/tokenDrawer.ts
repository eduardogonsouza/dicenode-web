import { readNumber, readText } from "@/utils/archive/entries";
import { elementLabel } from "@/utils/ordem/skills";
import { normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { isOrdem } from "@/utils/systems/systems";
import { searchBy } from "@/utils/search";
import type { LibraryEntry } from "@/utils/tabletop/model/library";

export type DrawerKind = "sheets" | "creatures";

export interface DrawerFact {
  label: string;
  value: string;
}

export interface DrawerEntry {
  id: string;
  kind: "token";
  name: string;
  image: string | null;
  facts: DrawerFact[];
  badge: string | null;
  characterId?: string;
}

export interface Pool {
  current: number;
  max: number | null;
}

export interface SheetEntry {
  id: string;
  characterId: string;
  name: string;
  image: string | null;
  player: string;
  master: boolean;
  points: DrawerFact[];
}

export interface CreatureEntry {
  id: string;
  name: string;
  image: string | null;
  system?: string;
  data: Record<string, unknown>;
  outside: boolean;
}

export interface DrawerSource {
  sheets: SheetEntry[];
  creatures: CreatureEntry[];
}

const UNKNOWN = "—";
export const SHOWN_POINTS = 2;

export const poolText = ({ current, max }: Pool) =>
  max === null ? `${current}` : `${current}/${max}`;

const numberText = (value: number | null) => (value === null ? UNKNOWN : `${value}`);

function sheetCard(sheet: SheetEntry): DrawerEntry {
  return {
    id: sheet.id,
    kind: "token",
    name: sheet.name,
    image: sheet.image,
    facts: [{ label: "Jogador", value: sheet.player }, ...sheet.points],
    badge: sheet.master ? "NPC" : null,
    characterId: sheet.characterId,
  };
}

function creatureFacts({ system, data }: CreatureEntry): DrawerFact[] {
  if (system && !isOrdem(system)) {
    return normalizeBlockSheet(data)
      .data.bars.slice(0, SHOWN_POINTS)
      .map(({ name, max }) => ({ label: name, value: `${max}` }));
  }
  return [
    { label: "Elemento", value: elementLabel(readText(data, "elemento")) ?? UNKNOWN },
    { label: "VD", value: numberText(readNumber(data, "vd")) },
    { label: "PV", value: numberText(readNumber(data, "pv")) },
  ];
}

function creatureCard(entry: CreatureEntry): DrawerEntry {
  const { id, name, image, data, outside } = entry;
  return {
    id,
    kind: "token",
    name,
    image,
    facts: creatureFacts(entry),
    badge: outside ? "pessoal" : data.origin ? "da mesa" : null,
  };
}

export function drawerEntries(
  kind: DrawerKind,
  source: DrawerSource,
  query: string,
): DrawerEntry[] {
  return kind === "sheets"
    ? searchBy(source.sheets, query, ["name", "player"]).map(sheetCard)
    : searchBy(source.creatures, query, ["name"]).map(creatureCard);
}

export function libraryDrawerEntries(
  entries: readonly LibraryEntry[],
  query: string,
): DrawerEntry[] {
  return searchBy(entries, query, ["name"]).map(({ id, name, image, source }) => ({
    id,
    kind: "token",
    name,
    image,
    facts: [],
    badge: source,
  }));
}
