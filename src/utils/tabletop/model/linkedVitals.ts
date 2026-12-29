import { TEMP_OF, vitalsChange, type VitalsDiff } from "@/utils/characters/vitalsDiff";
import { shownVitals, VITALS, type VitalKey } from "@/utils/characters/sheet";
import type { CharacterData } from "@/types/character";
import type { LinkedSheet, LinkedSheets, ResourcePool } from "@/types/editor";
import type { TokenEntity } from "@/types/tabletop";

export const NO_SHEETS: LinkedSheets = new Map();

const VITAL_OF: Record<ResourcePool, VitalKey> = { hp: "pv", pe: "pe", san: "san", pd: "pd" };
export const RESOURCE_POOLS = Object.keys(VITAL_OF) as ResourcePool[];

export function linkSheet(characterId: string | undefined, ownerId?: string): Partial<TokenEntity> {
  return characterId
    ? {
        characterId,
        ...(ownerId ? { ownerId } : {}),
        hp: undefined,
        pe: undefined,
        san: undefined,
        pd: undefined,
        conditions: undefined,
      }
    : { characterId };
}

export function sheetById(
  linked: LinkedSheets,
  characterId: string | undefined,
): LinkedSheet | undefined {
  const sheet = characterId ? linked.get(characterId) : undefined;
  return sheet === "unavailable" ? undefined : sheet;
}

export function sheetOf(token: TokenEntity, linked: LinkedSheets): LinkedSheet | undefined {
  return sheetById(linked, token.characterId);
}

function sheetPool(sheet: LinkedSheet, vital: VitalKey): NonNullable<TokenEntity["hp"]> {
  const current = sheet.data.vitals[vital];
  return { current, max: sheet.max?.[vital] ?? current };
}

export function poolOf(
  token: TokenEntity,
  linked: LinkedSheets,
  key: ResourcePool,
): TokenEntity["hp"] {
  if (!token.characterId) {
    return token[key];
  }
  const sheet = sheetOf(token, linked);
  if (!sheet) {
    return undefined;
  }
  return sheetPool(sheet, VITAL_OF[key]);
}

export function poolsFor(shown: readonly VitalKey[]): ResourcePool[] {
  return RESOURCE_POOLS.filter((key) => shown.includes(VITAL_OF[key]));
}

export function shownPools(sheet: LinkedSheet): ResourcePool[] {
  return poolsFor(shownVitals(sheet.data));
}

export function linkedCharacterIds(tokens: readonly TokenEntity[]): string[] {
  return [...new Set(tokens.flatMap((token) => (token.characterId ? [token.characterId] : [])))];
}

export function undoDiff(before: CharacterData, after: CharacterData): VitalsDiff {
  const diff = vitalsChange(after, before);
  for (const { key } of VITALS) {
    if (before.tempVitals[key] !== after.tempVitals[key]) {
      diff[TEMP_OF[key]] = before.tempVitals[key];
    }
  }
  return diff;
}
