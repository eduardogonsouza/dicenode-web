import { elements } from "@/utils/ordem/skills";
import { sameText, searchBy } from "@/utils/search";
import type { ArchiveEntry, ArchiveGroup, Creature, TokenItem } from "@/types/archive";
import type { CreatureOrder } from "@/types/browse";

export const LIBRARY_LINK_KEY = "libraryItemId";
export const ORPHAN_PREFIX = "criatura:";
export const TAGS_KEY = "etiquetas";
const NO_SHEET_GROUP = "sem-ficha";
const NO_ELEMENT_GROUP = "sem-elemento";

export function readNumber(data: Record<string, unknown>, key: string): number | null {
  const value = data[key];
  if (value === "" || value === null || value === undefined) {
    return null;
  }
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function readText(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

export function creatureTags(data: Record<string, unknown>): string[] {
  const value = data[TAGS_KEY];
  return Array.isArray(value)
    ? value.filter((tag): tag is string => typeof tag === "string" && tag.trim() !== "")
    : [];
}

export function linkedTokenId(creature: Creature): string | null {
  const link = creature.data[LIBRARY_LINK_KEY];
  return typeof link === "string" && link ? link : null;
}

export function archiveKeyOf(creature: Creature): string {
  return linkedTokenId(creature) ?? `${ORPHAN_PREFIX}${creature.id}`;
}

function entryOf(token: TokenItem | null, creature: Creature | null): ArchiveEntry {
  const data = creature?.data ?? {};
  const element = readText(data, "elemento");
  return {
    key: token ? token.id : `${ORPHAN_PREFIX}${creature?.id ?? ""}`,
    name: token?.name ?? creature?.name ?? "",
    token,
    creature,
    element: elements.some((entry) => entry.value === element) ? element : null,
    vd: readNumber(data, "vd"),
    tags: creatureTags(data),
    imageAssetId: token?.imageAssetId ?? creature?.imageAssetId ?? null,
  };
}

export function buildEntries(tokens: TokenItem[], creatures: Creature[]): ArchiveEntry[] {
  const tokenIds = new Set(tokens.map((token) => token.id));
  const sheetByToken = new Map<string, Creature>();
  const orphans: Creature[] = [];
  for (const creature of creatures) {
    const link = linkedTokenId(creature);
    if (link && tokenIds.has(link) && !sheetByToken.has(link)) {
      sheetByToken.set(link, creature);
    } else {
      orphans.push(creature);
    }
  }
  return [
    ...tokens.map((token) => entryOf(token, sheetByToken.get(token.id) ?? null)),
    ...orphans.map((creature) => entryOf(null, creature)),
  ];
}

export function sameNameHalves(
  entries: readonly ArchiveEntry[],
  entry: ArchiveEntry,
): ArchiveEntry[] {
  return entries.filter(
    (other) =>
      other.key !== entry.key &&
      sameText(other.name, entry.name) &&
      (entry.creature ? other.token && !other.creature : other.creature),
  );
}

function byName(left: ArchiveEntry, right: ArchiveEntry) {
  return left.name.localeCompare(right.name, "pt-BR");
}

function byChallenge(left: ArchiveEntry, right: ArchiveEntry) {
  return (right.vd ?? -1) - (left.vd ?? -1) || byName(left, right);
}

export function searchEntries(entries: readonly ArchiveEntry[], query: string) {
  return searchBy(entries, query, ["name", (entry) => entry.element ?? ""]);
}

export function groupEntries(
  entries: ArchiveEntry[],
  query = "",
  order: CreatureOrder = "vd",
): ArchiveGroup[] {
  const visible = searchEntries(entries, query);
  const compare = order === "vd" ? byChallenge : byName;
  const groups: ArchiveGroup[] = [
    ...elements.map(({ value, label, color }) => ({
      key: value,
      label,
      color,
      entries: visible.filter((entry) => entry.creature && entry.element === value),
    })),
    {
      key: NO_ELEMENT_GROUP,
      label: "Sem elemento",
      color: null,
      entries: visible.filter((entry) => entry.creature && entry.element === null),
    },
    {
      key: NO_SHEET_GROUP,
      label: "Tokens sem ficha",
      color: null,
      entries: visible.filter((entry) => !entry.creature),
    },
  ];
  return groups
    .map((group) => ({ ...group, entries: group.entries.toSorted(compare) }))
    .filter((group) => group.entries.length > 0);
}

export function entryPath(key: string) {
  return `/arquivo/${encodeURIComponent(key)}`;
}
