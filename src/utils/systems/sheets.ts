import type { BlockSheet } from "@/types/blockSheet";
import { newBlockSheet, normalizeBlockSheet } from "./blockSheet";
import { newFantasySheet, normalizeFantasySheet } from "./fantasy/schema";
import { newSurvivalSheet, normalizeSurvivalSheet } from "./survival/schema";
import { FANTASY_SYSTEM, SURVIVAL_SYSTEM } from "./systems";

export function readSystemSheet(
  system: string,
  raw: unknown,
): { data: BlockSheet; readOnly: boolean } {
  if (system === SURVIVAL_SYSTEM) return normalizeSurvivalSheet(raw);
  return system === FANTASY_SYSTEM ? normalizeFantasySheet(raw) : normalizeBlockSheet(raw);
}

export function newSystemSheet(system: string): BlockSheet {
  if (system === SURVIVAL_SYSTEM) return newSurvivalSheet();
  return system === FANTASY_SYSTEM ? newFantasySheet() : newBlockSheet();
}
