import type { BlockSheet } from "@/types/blockSheet";
import type { CatalogEntry } from "@/types/ordem";
import type { Received } from "@/types/sheetReceive";
import { GIVABLE } from "@/utils/catalog/give";
import { plainText } from "@/utils/richDoc";
import { receiveFantasy } from "./fantasy/receive";
import { normalizeFantasySheet } from "./fantasy/schema";
import { receiveFree } from "./free/receive";
import { normalizeFreeSheet } from "./free/schema";
import { NOT_FOR_SHEETS, refused } from "./received";
import { readSystemSheet } from "./sheets";
import { receiveSurvival } from "./survival/receive";
import { normalizeSurvivalSheet } from "./survival/schema";
import { blockSystemOf, FREE_SYSTEM, systemOf, type BlockSystem, type SystemSlug } from "./systems";

const FANTASY_KINDS = [
  "weapon",
  "item",
  "upgrade",
  "feat",
  "background",
  "class",
  "subclass",
  "species",
  "spell",
  "condition",
];
const SURVIVAL_KINDS = [
  "weapon",
  "item",
  "upgrade",
  "feat",
  "background",
  "class",
  "trail",
  "condition",
  "injury",
];

const KINDS: Record<SystemSlug, readonly string[]> = {
  "ordem-paranormal": GIVABLE,
  "fantasia-5e": FANTASY_KINDS,
  "sobrevivencia-zumbi": SURVIVAL_KINDS,
  livre: [...GIVABLE, ...FANTASY_KINDS, ...SURVIVAL_KINDS, "origin", "custom"],
};

export const NEWER_SHEET = "Esta ficha é de uma versão mais nova do site";

type Receive = (raw: unknown, entry: CatalogEntry, from: SystemSlug) => Received<BlockSheet>;

const RECEIVERS: Record<BlockSystem, Receive> = {
  "fantasia-5e": (raw, entry) => receiveFantasy(normalizeFantasySheet(raw).data, entry),
  "sobrevivencia-zumbi": (raw, entry) => receiveSurvival(normalizeSurvivalSheet(raw).data, entry),
  livre: (raw, entry, from) => receiveFree(normalizeFreeSheet(raw).data, entry, from),
};

const withPlainTexts = (entry: CatalogEntry): CatalogEntry => ({
  ...entry,
  data: JSON.parse(
    JSON.stringify(entry.data, (_, value: unknown) =>
      typeof value === "string" ? plainText(value) : value,
    ),
  ) as CatalogEntry["data"],
});

export const canReceive = (system: SystemSlug, kind: string): boolean =>
  KINDS[system].includes(kind);

export function receiveEntry(
  sheetSystem: string,
  raw: unknown,
  entry: CatalogEntry,
  entrySystem: SystemSlug,
): Received<BlockSheet> {
  const system = blockSystemOf(sheetSystem);
  if (readSystemSheet(system, raw).readOnly) return refused(NEWER_SHEET);
  if (!canReceive(system, entry.kind)) return refused(NOT_FOR_SHEETS);
  const given = RECEIVERS[system](raw, withPlainTexts(entry), entrySystem);
  return given.ok ? { ok: true, data: readSystemSheet(system, given.data).data } : given;
}

export function fitsEntry(
  sheet: { system: string; campaignId: string | null },
  entry: CatalogEntry,
  entrySystem: SystemSlug,
  campaignSystem: (campaignId: string) => string | undefined,
): boolean {
  if (entry.campaignId && entry.campaignId !== sheet.campaignId) return false;
  const system = systemOf(sheet.system)?.slug;
  if (system === entrySystem) return true;
  return (
    system === FREE_SYSTEM &&
    sheet.campaignId !== null &&
    systemOf(campaignSystem(sheet.campaignId) ?? "")?.slug === entrySystem
  );
}
