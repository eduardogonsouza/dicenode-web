import { expect, test } from "vitest";
import type { RollResult } from "@/types/dice";
import { barValues } from "@/utils/systems/blockSheet";
import {
  dangerCheck,
  lostControl,
  outburst,
  renameLabel,
  setAttribute,
  testRequest,
  weaponDamage,
} from "@/utils/systems/survival/rules";
import { newSurvivalSheet, normalizeSurvivalSheet } from "@/utils/systems/survival/schema";

const points = (sheet: ReturnType<typeof newSurvivalSheet>) =>
  barValues(sheet).map(({ name, current, max }) => `${name} ${current}/${max}`);

test("a ficha nova nasce pronta e a Tensão começa em 0", () => {
  const sheet = newSurvivalSheet();
  expect(Object.values(sheet.attributes)).toEqual([2, 2, 2, 2]);
  expect(Object.values(sheet.skills)).toEqual(Array(12).fill(0));
  expect(points(sheet)).toEqual(["Vida 5/5", "Tensão 0/7"]);
  expect(sheet.vitals).toEqual({ vida: 5, tensao: 0 });
  expect(sheet.supplies.map(({ name, level }) => `${name} ${level}`)).toEqual([
    "Comida 3",
    "Água 3",
    "Munição 3",
  ]);
  expect(points(normalizeSurvivalSheet({ v: 1, attributes: { forca: 4 } }).data)).toEqual([
    "Vida 7/7",
    "Tensão 0/7",
  ]);
  expect(normalizeSurvivalSheet({ v: 2 }).readOnly).toBe(true);
  expect(normalizeSurvivalSheet(sheet).data).toEqual(sheet);
});

test("o teste soma atributo, perícia e ajuste, com um dado por ponto de Tensão", () => {
  const strong = newSurvivalSheet();
  strong.attributes.forca = 5;
  strong.skills.briga = 5;
  strong.vitals.tensao = 7;
  expect(testRequest(strong, "briga", 3)).toMatchObject({
    sides: 6,
    count: 20,
    riskDice: 7,
    mode: "count-sixes",
    label: "Briga",
  });
  const weak = setAttribute(newSurvivalSheet(), "agilidade", 1);
  expect(testRequest(weak, "pontaria", -3)).toMatchObject({ count: 1, riskDice: 0 });
  expect(testRequest(strong, "briga", 9)).toMatchObject({ count: 20 });
});

test("a Vida acompanha a Força", () => {
  const strong = setAttribute(newSurvivalSheet(), "forca", 4);
  const full = { ...strong, vitals: { ...strong.vitals, vida: 7 } };
  expect(points(full)[0]).toBe("Vida 7/7");
  expect(points(setAttribute(full, "forca", 2))[0]).toBe("Vida 5/5");
});

test("o descontrole conta só os 1 de Tensão", () => {
  const roll = { rolls: [1, 6, 1, 1, 3], riskDice: 3, mode: "count-sixes" } as RollResult;
  expect(lostControl(roll)).toBe(2);
  expect(lostControl({ ...roll, riskDice: 0 })).toBe(0);
  expect([2, 3, 4, 7, 8, 12].map((value) => outburst(value).name)).toEqual([
    "Mão trêmula",
    "Mão trêmula",
    "Barulho",
    "Fuga",
    "Surto",
    "Surto",
  ]);
});

test("dano da arma e teste do Perigo", () => {
  expect(weaponDamage({ damage: 2 }, 3)).toBe(4);
  expect(weaponDamage({ damage: 2 }, 0)).toBe(0);
  expect(dangerCheck(3, 3)).toEqual({ arrives: true, filled: 1 });
  expect(dangerCheck(3, 4)).toEqual({ arrives: false, filled: 3 });
  expect(dangerCheck(0, 1)).toEqual({ arrives: false, filled: 0 });
});

test("o nome trocado vale na ficha e na barra, e vazio volta ao original", () => {
  const renamed = renameLabel(newSurvivalSheet(), "tensao", "Medo");
  expect(points(renamed)[1]).toBe("Medo 0/7");
  expect(points(normalizeSurvivalSheet(renamed).data)[1]).toBe("Medo 0/7");
  expect(points(renameLabel(renamed, "tensao", " "))[1]).toBe("Tensão 0/7");
  expect(testRequest(renameLabel(renamed, "briga", "Pancada"), "briga", 0).label).toBe("Pancada");
});
