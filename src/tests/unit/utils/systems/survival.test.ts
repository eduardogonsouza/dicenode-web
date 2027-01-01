import { expect, test } from "vitest";
import type { CatalogEntry } from "@/types/ordem";
import { settle } from "@/utils/systems/guides/guide";
import {
  attributeLimit,
  skillLimit,
  survivalGuide,
  type SurvivalChoices,
} from "@/utils/systems/guides/survival";
import { survivalConditionRoll } from "@/utils/systems/survival/conditions";
import { setAttribute, tensionRise, testRequest } from "@/utils/systems/survival/rules";
import { newSurvivalSheet } from "@/utils/systems/survival/schema";

const entryOf = (kind: string, id: string, name: string, data: CatalogEntry["data"]) => ({
  id,
  kind,
  slug: id,
  name,
  source: "DiceNode",
  ownerId: null,
  campaignId: null,
  data,
});
const book: CatalogEntry[] = [
  entryOf("class", "protetor", "Protetor", {
    skill: "briga",
    features: [{ name: "Atrás de mim", text: "Entra na frente." }],
  }),
  entryOf("class", "vigia", "Vigia", {
    skill: "atencao",
    features: [{ name: "Primeiro turno", text: "Dorme depois." }],
  }),
  entryOf("background", "cozinheira", "Cozinheira", {
    skills: ["sobrevivencia", "cuidados"],
    items: "Faca de cozinha, sal e uma panela com tampa",
  }),
  entryOf("feat", "osso-duro", "Osso duro", { description: "Tenta de novo." }),
];
const blank = survivalGuide.blank();
const adult: SurvivalChoices = {
  ...blank,
  archetypeId: "protetor",
  backgroundId: "cozinheira",
  talentId: "osso-duro",
  attributes: { forca: 5, agilidade: 3, raciocinio: 3, empatia: 3 },
  skills: { ...blank.skills, briga: 3, sobrevivencia: 3, cuidados: 2, vigor: 1, folego: 1 },
  name: "Rita",
};

test("o guia e o teste seguem a regra: pontos da idade, limites, e um dado por ponto de Tensão", () => {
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
  expect(tensionRise(newSurvivalSheet(), "sobe")).toBe(1);
  expect(tensionRise(newSurvivalSheet(), "fica")).toBe(0);
  expect(tensionRise(strong, "sobe")).toBe(0);

  expect(attributeLimit(adult, book, "forca")).toBe(5);
  expect(attributeLimit(adult, book, "agilidade")).toBe(4);
  expect(skillLimit(adult, book, "cuidados")).toBe(3);
  expect(skillLimit(adult, book, "vigor")).toBe(1);
  expect(survivalGuide.missing(adult, book).filter(Boolean)).toEqual(["Crie um laço"]);
  const young: SurvivalChoices = { ...adult, age: "young" };
  expect(survivalGuide.missing(young, book).slice(1, 3)).toEqual([
    "Distribua 1 ponto de atributo",
    "2 pontos a mais nas perícias",
  ]);

  const built = survivalGuide.build(adult, book);
  expect(built).toMatchObject({
    archetype: "protetor",
    bars: [{ max: 8 }, { max: 7 }],
    vitals: { vida: 8, tensao: 0 },
    attributes: adult.attributes,
    skills: adult.skills,
    talents: [{ name: "Atrás de mim" }, { name: "Antecedente: Cozinheira" }, { name: "Osso duro" }],
    gear: [{ name: "Faca de cozinha" }, { name: "Sal" }, { name: "Uma panela com tampa" }],
    supplies: [{ level: 3 }, { level: 3 }, { level: 3 }],
  });
  const swapped = settle(survivalGuide, { ...adult, archetypeId: "vigia" }, book);
  expect(swapped.lost).toEqual([]);
  expect(swapped.choices).toMatchObject({ attributes: { forca: 4 }, skills: { briga: 1 } });
  expect(JSON.stringify(survivalGuide.build(swapped.choices, book))).not.toContain("Atrás de mim");
  const orphan = settle(survivalGuide, adult, book.slice(1));
  expect(orphan.lost).toHaveLength(1);
  expect(orphan.choices.archetypeId).toBeNull();
});
