import { expect, test } from "vitest";
import { barValues } from "@/utils/systems/blockSheet";
import {
  criticalDamage,
  d20Request,
  deathSave,
  longRest,
  modifier,
  proficiency,
  saveBonus,
  setSlots,
  shortRest,
  skillBonus,
  spellNumbers,
  withSpentFrom,
} from "@/utils/systems/fantasy/rules";
import { newFantasySheet, normalizeFantasySheet } from "@/utils/systems/fantasy/schema";

const cleric = () => {
  const sheet = newFantasySheet();
  return {
    ...sheet,
    level: 5,
    abilities: { ...sheet.abilities, sab: 16 },
    spellAbility: "sab" as const,
  };
};

test("modificador e proficiência", () => {
  expect([1, 8, 9, 10, 11, 16, 30].map(modifier)).toEqual([-5, -1, -1, 0, 0, 3, 10]);
  expect([1, 4, 5, 9, 13, 17, 20].map(proficiency)).toEqual([2, 2, 3, 4, 5, 6, 6]);
});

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

test("vantagem e desvantagem pedem dois dados", () => {
  expect(d20Request(5, "normal", "Percepção")).toMatchObject({ sides: 20, count: 1, modifier: 5 });
  expect(d20Request(5, "advantage", "x")).toMatchObject({ count: 2, mode: "keep-highest" });
  expect(d20Request(5, "disadvantage", "x")).toMatchObject({ count: 2, mode: "keep-lowest" });
});

test("o crítico dobra os dados, não o bônus, e divide o que passa de 20", () => {
  expect(criticalDamage("1d8+3")).toBe("2d8+3");
  expect(criticalDamage("10d6")).toBe("20d6");
  expect(criticalDamage("2d6+1d4-1")).toBe("4d6+2d4-1");
  expect(criticalDamage("12d6+2")).toBe("20d6+4d6+2");
  expect(criticalDamage("nada")).toBe("nada");
});

test("baixar os espaços leva os gastos junto", () => {
  const sheet = setSlots(cleric(), 0, { max: 4, spent: 3 });
  expect(setSlots(sheet, 0, { max: 2 }).slots[0]).toEqual({ max: 2, spent: 2 });
  expect(sheet.slots).toHaveLength(9);
  expect(normalizeFantasySheet({ slots: [{ max: 1, spent: 9 }] }).data.slots[0]).toEqual({
    max: 1,
    spent: 1,
  });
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

test("teste contra a morte", () => {
  const start = { passed: 1, failed: 1 };
  expect(deathSave(start, 10)).toEqual({ passed: 2, failed: 1, wakes: false });
  expect(deathSave(start, 9)).toEqual({ passed: 1, failed: 2, wakes: false });
  expect(deathSave(start, 1)).toEqual({ passed: 1, failed: 3, wakes: false });
  expect(deathSave(start, 20)).toEqual({ passed: 0, failed: 0, wakes: true });
});

test("a ficha nova lê e volta igual", () => {
  const sheet = newFantasySheet();
  expect(barValues(sheet)[0]).toMatchObject({ id: "pv", name: "Pontos de vida", current: 10 });
  expect(normalizeFantasySheet(sheet).data).toEqual(sheet);
  expect(normalizeFantasySheet({ v: 2 }).readOnly).toBe(true);
  const odd = normalizeFantasySheet({ level: 99, abilities: { for: 0, des: 31 } }).data;
  expect(odd).toMatchObject({ level: 20, abilities: { for: 1, des: 30, con: 10 } });
});
