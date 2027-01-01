import type { BlockSheet } from "@/types/blockSheet";
import type { Received } from "@/types/sheetReceive";
import { sameText } from "@/utils/search";
import { ENTRY_NAME_LIMIT, MAX_SHEET_CONDITIONS } from "./blockSheet";

export const CONDITION_KINDS: readonly string[] = ["condition", "injury"];

export const NOT_FOR_SHEETS = "Isso não entra direto numa ficha";

export const refused = (reason: string) => ({ ok: false, reason }) as const;
export const accepted = <T>(data: T) => ({ ok: true, data }) as const;
export const fullOf = (limit: string) => refused(`A ficha guarda até ${limit}`);

export function receiveCondition<T extends BlockSheet>(sheet: T, given: string): Received<T> {
  const name = given.trim().slice(0, ENTRY_NAME_LIMIT);
  if (sheet.conditions.some((known) => sameText(known, name))) {
    return refused("Essa condição já está na ficha");
  }
  return sheet.conditions.length >= MAX_SHEET_CONDITIONS
    ? fullOf(`${MAX_SHEET_CONDITIONS} condições`)
    : accepted({ ...sheet, conditions: [...sheet.conditions, name] });
}
