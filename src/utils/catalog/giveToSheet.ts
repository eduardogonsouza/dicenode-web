import type { BlockSheet } from "@/types/blockSheet";
import type { CharacterData, CharacterRecord } from "@/types/character";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import type { Received } from "@/types/sheetReceive";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { NEWER_SHEET, receiveEntry } from "@/utils/systems/receive";
import { refused } from "@/utils/systems/received";
import { readSystemSheet } from "@/utils/systems/sheets";
import {
  blockSystemOf,
  systemOf,
  type BlockSystem,
  type SystemSlug,
} from "@/utils/systems/systems";
import { giveEntry } from "./give";

type SheetData = CharacterData | BlockSheet;

interface Giving {
  record: CharacterRecord;
  entry: CatalogEntry;
  from: SystemSlug;
  loadCatalog: (campaignId: string | null) => Promise<OrdemCatalog>;
}

interface Given {
  before: SheetData;
  received: Received<SheetData>;
}

async function giveOrdem({ record, entry, loadCatalog }: Giving): Promise<Given> {
  const catalog = await loadCatalog(record.campaignId);
  const { data, readOnly } = normalizeCharacter(record.data);
  return {
    before: data,
    received: readOnly ? refused(NEWER_SHEET) : giveEntry(data, entry, catalog),
  };
}

const giveBlock =
  (system: BlockSystem) =>
  ({ record, entry, from }: Giving): Promise<Given> =>
    Promise.resolve({
      before: readSystemSheet(system, record.data).data,
      received: receiveEntry(system, record.data, entry, from),
    });

const GIVERS: Record<SystemSlug, (giving: Giving) => Promise<Given>> = {
  "ordem-paranormal": giveOrdem,
  "fantasia-5e": giveBlock("fantasia-5e"),
  "sobrevivencia-zumbi": giveBlock("sobrevivencia-zumbi"),
  livre: giveBlock("livre"),
};

export const giveToSheet = (giving: Giving): Promise<Given> =>
  GIVERS[systemOf(giving.record.system)?.slug ?? blockSystemOf(giving.record.system)](giving);

export const addedConditions = (before: SheetData, after: SheetData): string[] =>
  after.conditions.filter((name) => !before.conditions.includes(name));
