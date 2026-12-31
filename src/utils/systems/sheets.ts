import type { BlockSheet } from "@/types/blockSheet";
import { newBlockSheet, normalizeBlockSheet } from "./blockSheet";
import { newFantasySheet, normalizeFantasySheet } from "./fantasy/schema";
import { newSurvivalSheet, normalizeSurvivalSheet } from "./survival/schema";
import { blockSystemOf, type BlockSystem } from "./systems";

interface SheetFormat {
  read: (raw: unknown) => { data: BlockSheet; readOnly: boolean };
  blank: () => BlockSheet;
}

const FORMATS: Record<BlockSystem, SheetFormat> = {
  "fantasia-5e": { read: normalizeFantasySheet, blank: newFantasySheet },
  "sobrevivencia-zumbi": { read: normalizeSurvivalSheet, blank: newSurvivalSheet },
  livre: { read: normalizeBlockSheet, blank: newBlockSheet },
};

export function readSystemSheet(
  system: string,
  raw: unknown,
): { data: BlockSheet; readOnly: boolean } {
  return FORMATS[blockSystemOf(system)].read(raw);
}

export function newSystemSheet(system: string): BlockSheet {
  return FORMATS[blockSystemOf(system)].blank();
}
