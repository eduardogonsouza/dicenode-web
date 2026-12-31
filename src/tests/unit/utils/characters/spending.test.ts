import { describe, expect, it } from "vitest";
import { applyLevel, levelPlan, NO_CHOICES } from "@/utils/characters/levelUp";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { restGains } from "@/utils/characters/rest";
import { powerCost } from "@/utils/catalog/powerCost";
import {
  diceInText,
  powerUse,
  ritualDifficulty,
  ritualTurnLimit,
  ritualVersions,
  turnLimit,
} from "@/utils/characters/spending";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";
import type { CatalogEntry } from "@/types/ordem";

const entry = (kind: string, slug: string, data: Record<string, unknown>): CatalogEntry => ({
  id: slug,
  kind,
  slug,
  name: slug,
  source: "base",
  ownerId: null,
  campaignId: null,
  data,
});

const formula = { base: 20, perNex: 4, attribute: "vig", attributeInGain: true };
const catalog = buildOrdemCatalog([
  entry("nex", "nex-15", { nex: 15, level: 3, effortLimit: 3 }),
  entry("nex", "nex-20", { nex: 20, level: 4, effortLimit: 4 }),
  entry("class", "combatente", {
    progression: "nex",
    pv: formula,
    pe: formula,
    san: formula,
    skills: { trained: [], choices: [], freeBase: 1, freeUsesIntellect: true },
    abilities: [],
    nexTable: [{ nex_percentual: 20, habilidades: ["Aumento de atributo"] }],
  }),
  entry("ritual", "decadencia", {
    circle: 1,
    element: "morte",
    execution: "padrão",
    range: "toque",
    target: "1 ser",
    duration: "instantânea",
    resistance: "Fortitude reduz à metade",
    description: "As trevas definham o alvo: 2d8+2 de dano de Morte.",
    upgrades: ["Discente (+2 PE): sem resistência e dano de 3d8+3. Requer 2º círculo."],
  }),
]);

const { data } = normalizeCharacter({
  attributes: { agi: 1, for: 1, int: 1, pre: 2, vig: 2 },
  klass: { id: "combatente", label: "Combatente" },
  progression: { nex: 15 },
  vitals: { pv: 10, pe: 5, san: 5, pd: 0 },
});

describe("gasto de PE", () => {
  it("soma o custo extra da versão e acha os dados no texto do livro", () => {
    expect(ritualVersions({ id: "decadencia", label: "Decadência" }, catalog)).toMatchObject([
      { label: "Normal", cost: 1, dice: "2d8+2" },
      { label: "Discente", cost: 3, dice: "3d8+3" },
    ]);
  });

  it("calcula a DT do ritual e o limite por turno", () => {
    const efficient = {
      id: "eficiente",
      label: "Rituais Eficientes",
      description: "+5 na DT para resistir a todos os seus rituais.",
    };
    expect(ritualDifficulty(data, catalog)).toBe(15);
    expect(ritualDifficulty({ ...data, powers: [efficient] }, catalog)).toBe(20);
    const power = (label: string, description: string) => ({ id: label, label, description });
    const devoted = {
      ...data,
      powers: [
        power("Dedicação", "+1 PE. O limite de PE por turno sobe em 1, sem mudar a DT."),
        power("Presença Poderosa", "Soma Presença ao limite de PE por turno, só para rituais."),
      ],
    };
    expect(turnLimit(devoted, catalog)).toEqual({
      total: 4,
      text: "3\u00a0do NEX\u00a015% + 1\u00a0Dedicação",
    });
    expect(ritualTurnLimit(devoted, catalog)).toBe(6);
    expect(ritualDifficulty(devoted, catalog)).toBe(15);
  });

  it("não rola bônus de arma nem dano multiplicado", () => {
    expect(diceInText("A arma causa +1d6 de dano do tipo do elemento.")).toBe("");
    expect(diceInText("o bônus de dano vira +2d6")).toBe("");
    expect(diceInText("todos sofrem 3d10 x 10 de dano de Energia")).toBe("");
  });

  it("lê custo e bônus do poder, e não inventa bônus de dado", () => {
    const special = "Ao atacar, gasta 2 PE para +5 no ataque ou dano.";
    expect(powerUse("Ataque Especial (3 PE, +10)", special)).toMatchObject({ cost: 3, bonus: 10 });
    expect(powerUse("Ataque Especial", special)).toMatchObject({ cost: 2, bonus: 5 });
    expect(powerUse("Mãos Firmes", "gasta 2 PE para +1d20 no teste.")).toMatchObject({ bonus: 0 });
    expect(powerUse("Passivo", "Recebe +2 em Diplomacia.")).toBeNull();
  });

  it("usa o custo escrito no poder antes do custo do texto", () => {
    const text = "Gaste 2 PE para agir.";
    expect(powerUse("Eco", text, "4")).toMatchObject({ cost: 4 });
    expect(powerUse("Eco", text, "0")).toBeNull();
    expect(powerUse("Eco", text, "1 PE por turno")).toBeNull();
    expect(powerCost([text], "0")).toBeNull();
    expect(powerCost([text], "1 PE por turno")).toMatchObject({
      amount: null,
      written: "1 PE por turno",
    });
  });
});

describe("custo escrito de outros jeitos", () => {
  it("lê ação com custo, custo no começo e o campo Custo", () => {
    const amount = (text: string, written = "") => powerCost([text], written)?.amount;
    expect(amount("Com uma ação padrão e 5 PE, cada aliado recebe uma ação.")).toBe(5);
    expect(amount("Ação completa e 5 PD para produzir um item.")).toBe(5);
    expect(amount("Custo: 2 PD. Some na névoa.")).toBe(2);
    expect(amount("3 pd: some na névoa.")).toBe(3);
    expect(amount("Some na névoa.", "2 PD")).toBe(2);
  });

  it("deixa escolher quanto gastar quando o custo é por alvo", () => {
    expect(powerCost(["Com uma ação padrão e 1 PE por aliado em alcance curto, ajuda."])).toEqual({
      amount: null,
      unit: "PE",
      written: "1 PE por aliado",
    });
  });

  it("não cobra ganho nem uso de graça", () => {
    expect(powerCost(["+3 PE e treinamento em Ocultismo."])).toBeNull();
    expect(powerCost(["Produz o efeito básico sem custo em PE."])).toBeNull();
    expect(powerCost(["Ativa itens paranormais sem pagar o custo em PE."])).toBeNull();
  });
});

describe("subir de NEX", () => {
  it("pede o atributo e sobe os pontos atuais junto com o máximo", () => {
    const plan = levelPlan(data, catalog);
    expect(plan).toMatchObject({ nex: 20, asks: { attribute: true, power: false, skills: 0 } });
    const risen = applyLevel(data, catalog, 20, { ...NO_CHOICES, attribute: "for" });
    expect(risen.attributes.for).toBe(2);
    expect(risen.vitals.pv - data.vitals.pv).toBe(6);
  });
});

describe("descanso", () => {
  const rest = { place: "precaria", sleep: true, relax: true, relaxing: 2, dish: "nutritivo" };

  it("usa o limite de PE, o conforto e o prato", () => {
    expect(restGains(data, catalog, rest)).toEqual({ pv: 4, pe: 1, san: 3 });
    expect(restGains(data, catalog, { ...rest, place: "luxuosa", dish: "" })).toEqual({
      pv: 9,
      pe: 9,
      san: 11,
    });
  });
});
