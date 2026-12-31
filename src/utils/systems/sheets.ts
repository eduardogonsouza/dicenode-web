import type { BlockSheet } from "@/types/blockSheet";
import { newBlockSheet, normalizeBlockSheet } from "./blockSheet";
import { newSurvivalSheet, normalizeSurvivalSheet } from "./survival/schema";
import { SURVIVAL_SYSTEM } from "./systems";

export function readSystemSheet(
  system: string,
  raw: unknown,
): { data: BlockSheet; readOnly: boolean } {
  return system === SURVIVAL_SYSTEM ? normalizeSurvivalSheet(raw) : normalizeBlockSheet(raw);
}

export function newSystemSheet(system: string): BlockSheet {
  return system === SURVIVAL_SYSTEM ? newSurvivalSheet() : newBlockSheet();
}
