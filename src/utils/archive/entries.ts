import { elements } from "@/utils/ordem/skills";
import { isOrdem } from "@/utils/systems/systems";
import { plainText } from "@/utils/richDoc";
import { sameText, searchBy } from "@/utils/search";
import type { ArchiveEntry, Creature, TokenItem } from "@/types/archive";
import type { CreatureOrder } from "@/types/browse";

export const LIBRARY_LINK_KEY = "libraryItemId";
export const ORPHAN_PREFIX = "criatura:";
export const TAGS_KEY = "etiquetas";
const BEHAVIOR_KEYS = ["acoes", "habilidades"] as const;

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
  const own = creature?.data ?? {};
  const data = creature && isOrdem(creature.system) ? own : {};
  const element = readText(data, "elemento");
  return {
    key: token ? token.id : `${ORPHAN_PREFIX}${creature?.id ?? ""}`,
    name: token?.name ?? creature?.name ?? "",
    token,
    creature,
    element: elements.some((entry) => entry.value === element) ? element : null,
    vd: readNumber(data, "vd"),
    tags: creatureTags(own),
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
  if (left.vd === null || right.vd === null) {
    return Number(left.vd === null) - Number(right.vd === null) || byName(left, right);
  }
  return left.vd - right.vd || byName(left, right);
}

function behaviorOf({ creature }: ArchiveEntry) {
  const data = creature?.data ?? {};
  return BEHAVIOR_KEYS.map((key) => plainText(readText(data, key))).join(" ");
}

export function searchEntries(entries: readonly ArchiveEntry[], query: string) {
  return searchBy(entries, query, ["name", (entry) => entry.element ?? "", behaviorOf]);
}

export function sortEntries(entries: readonly ArchiveEntry[], order: CreatureOrder) {
  return entries.toSorted(order === "vd" ? byChallenge : byName);
}

export function entryPath(key: string) {
  return `/arquivo/${encodeURIComponent(key)}`;
}
