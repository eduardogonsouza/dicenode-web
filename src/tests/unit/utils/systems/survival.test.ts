import { expect, test } from "vitest";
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
});
