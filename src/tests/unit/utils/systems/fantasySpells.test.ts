import { expect, test } from "vitest";
import { spellDice } from "@/utils/systems/fantasy/rules";
import { newFantasySheet } from "@/utils/systems/fantasy/schema";

const roll = (dice: string, higher = "", ability = false) => ({
  name: "Dano",
  dice,
  higher,
  ability,
});

test("o dano cresce com o círculo do espaço, e o do truque, com o nível", () => {
  const sheet = {
    ...newFantasySheet(),
    level: 11,
    spellAbility: "sab" as const,
    abilities: { ...newFantasySheet().abilities, sab: 16 },
  };
  expect(spellDice(sheet, { level: 3 }, roll("8d6", "1d6"), 3)).toBe("8d6");
  expect(spellDice(sheet, { level: 3 }, roll("8d6", "1d6"), 4)).toBe("9d6");
  expect(spellDice(sheet, { level: 0 }, roll("1d8", "1d8"), 0)).toBe("3d8");
  expect(spellDice(sheet, { level: 1 }, roll("2d8", "2d8", true), 2)).toBe("4d8+3");
  expect(spellDice(sheet, { level: 1 }, roll("2d4+4", "5"), 3)).toBe("2d4+14");
  expect(spellDice(sheet, { level: 6 }, roll("10d6+40", "3d6"), 9)).toBe("19d6+40");
});
