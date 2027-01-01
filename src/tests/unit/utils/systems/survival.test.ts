import { expect, test } from "vitest";
import { survivalConditionRoll } from "@/utils/systems/survival/conditions";
import { setAttribute, testRequest } from "@/utils/systems/survival/rules";
import { newSurvivalSheet } from "@/utils/systems/survival/schema";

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

  expect(survivalConditionRoll(["Doente"], "briga")).toEqual({
    adjust: -1,
    reasons: ["Doente: um dado a menos"],
  });
  expect(survivalConditionRoll(["encharcado", "DOENTE"], "furtividade").adjust).toBe(-2);
  expect(survivalConditionRoll(["Encharcado"], "movimento").adjust).toBe(-1);
  expect(survivalConditionRoll(["Encharcado"], "briga")).toEqual({ adjust: 0, reasons: [] });
  expect(survivalConditionRoll(["Apavorado", "Olho perdido"], "pontaria").adjust).toBe(0);
  expect(testRequest(strong, "briga", 0, -1)).toMatchObject({ count: 16, riskDice: 7 });
  expect(testRequest(strong, "briga", -3, -1)).toMatchObject({ count: 13 });
  expect(testRequest(weak, "pontaria", 0, -2)).toMatchObject({ count: 1 });
});
