import type { FreeItem } from "@/types/freeSheet";
import { parseTypedDice } from "@/utils/dice/dice";
import { DICE_LIMIT, ENTRY_NAME_LIMIT } from "../blockSheet";
import { MAX_ITEM_ROLLS } from "./schema";

type ItemRolls = FreeItem["rolls"];

export const writeItemRolls = (rolls: ItemRolls) =>
  rolls.map(({ name, dice }) => `${name}: ${dice}`).join("\n");

export function readItemRolls(text: string, itemName: string): ItemRolls | null {
  const lines = text.split("\n").filter((line) => line.trim());
  const rolls = lines.map((line) => {
    const split = line.lastIndexOf(":");
    return {
      name: line.slice(0, Math.max(split, 0)).trim().slice(0, ENTRY_NAME_LIMIT) || itemName,
      dice: line.slice(split + 1).trim(),
    };
  });
  const readable = rolls.every(
    ({ dice }) => dice.length <= DICE_LIMIT && parseTypedDice(dice).expression !== null,
  );
  return readable && rolls.length <= MAX_ITEM_ROLLS ? rolls : null;
}
