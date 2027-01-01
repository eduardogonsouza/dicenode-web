import { z } from "zod";
import type { FreeSheet } from "@/types/freeSheet";
import { freeText, list, looseInteger, requiredText } from "@/utils/schema";
import {
  blockSheetShape,
  DICE_LIMIT,
  ENTRY_NAME_LIMIT,
  ENTRY_TEXT_LIMIT,
  NAME_LIMIT,
  readVersioned,
  uniqueEntries,
  versionFor,
} from "../blockSheet";

export const MAX_ITEMS = 100;
export const MAX_ITEM_ROLLS = 6;
export const QUANTITY_RANGE = { min: 0, max: 9_999 };

const freeSheet = z.object({
  ...blockSheetShape,
  items: uniqueEntries(
    z.object({
      id: requiredText(NAME_LIMIT),
      name: requiredText(ENTRY_NAME_LIMIT),
      quantity: looseInteger(1, QUANTITY_RANGE.min, QUANTITY_RANGE.max),
      text: freeText(ENTRY_TEXT_LIMIT),
      rolls: list(
        z.object({ name: requiredText(ENTRY_NAME_LIMIT), dice: requiredText(DICE_LIMIT) }),
        MAX_ITEM_ROLLS,
      ),
    }),
    MAX_ITEMS,
  ),
});

export const freeVersion = ({ items }: Pick<FreeSheet, "items">) => versionFor([items]);

export function normalizeFreeSheet(raw: unknown): { data: FreeSheet; readOnly: boolean } {
  return readVersioned(freeSheet, raw, freeVersion);
}

export function newFreeSheet(): FreeSheet {
  return normalizeFreeSheet({
    bars: [{ id: "vida", name: "Vida", max: 10 }],
    vitals: { vida: 10 },
  }).data;
}
