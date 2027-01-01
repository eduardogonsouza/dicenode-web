import { expect, test } from "vitest";
import { barValues } from "@/utils/systems/blockSheet";
import {
  longRest,
  saveBonus,
  setSlots,
  shortRest,
  skillBonus,
  spellNumbers,
  withSpentFrom,
} from "@/utils/systems/fantasy/rules";
import { newFantasySheet } from "@/utils/systems/fantasy/schema";

const cleric = () => {
  const sheet = newFantasySheet();
  return {
    ...sheet,
    level: 5,
    abilities: { ...sheet.abilities, sab: 16 },
    spellAbility: "sab" as const,
  };
};

test("perícia, resistência e magia somam a proficiência", () => {
  const sheet = cleric();
  expect(skillBonus(sheet, "percepcao")).toBe(3);
  expect(skillBonus({ ...sheet, skills: { ...sheet.skills, percepcao: 1 } }, "percepcao")).toBe(6);
  expect(skillBonus({ ...sheet, skills: { ...sheet.skills, percepcao: 2 } }, "percepcao")).toBe(9);
  expect(saveBonus(sheet, "sab")).toBe(3);
  expect(saveBonus({ ...sheet, saves: { ...sheet.saves, sab: true } }, "sab")).toBe(6);
  expect(spellNumbers(sheet)).toEqual({ difficulty: 14, attack: 6 });
  expect(spellNumbers({ ...sheet, spellAbility: null })).toBeNull();
});

test("descanso longo devolve tudo, o curto só o que é curto, e dá para voltar", () => {
  const uses = (reset: "short" | "long") => ({ max: 2, spent: 2, reset });
  const tired = {
    ...setSlots(cleric(), 0, { max: 4, spent: 3 }),
    vitals: { pv: 1 },
    tempVitals: { pv: 5 },
    hitDice: { size: 8 as const, spent: 2 },
    deathSaves: { passed: 1, failed: 2 },
    features: [
      { id: "a", name: "Canalizar", text: "", uses: uses("short") },
      { id: "b", name: "Intervenção", text: "", uses: uses("long") },
    ],
  };
  const spent = (sheet: typeof tired) => sheet.features.map((feature) => feature.uses.spent);
  const short = shortRest(tired) as typeof tired;
  expect(spent(short)).toEqual([0, 2]);
  expect(short).toMatchObject({ vitals: { pv: 1 }, hitDice: { spent: 2 }, slots: tired.slots });
  const long = longRest(tired) as typeof tired;
  expect(spent(long)).toEqual([0, 0]);
  expect(barValues(long)[0]).toMatchObject({ current: 10, max: 10, temp: 0 });
  expect(long.slots[0]).toEqual({ max: 4, spent: 0 });
  expect(long).toMatchObject({ hitDice: { spent: 0 }, deathSaves: { passed: 0, failed: 0 } });
  const back = withSpentFrom(long, tired) as typeof tired;
  expect(spent(back)).toEqual([2, 2]);
  expect(back).toMatchObject({ slots: tired.slots, hitDice: { spent: 2 } });
});
