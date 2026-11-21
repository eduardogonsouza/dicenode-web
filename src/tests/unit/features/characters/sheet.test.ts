import { describe, expect, it } from "vitest";
import { emptyCharacterData } from "@/utils/characters/normalize";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";
import type { CatalogEntry } from "@/types/ordem";
import {
  adjustVital,
  attributeTest,
  maxVitals,
  pickedRef,
  proficienciesOf,
  setTempVital,
  setVital,
  setVitalMax,
} from "@/utils/characters/sheet";
import { powerSlots, progression } from "@/utils/characters/progression";

const combatente: CatalogEntry = {
  id: "1",
  kind: "class",
  slug: "combatente",
  name: "Combatente",
  source: "base",
  ownerId: null,
  campaignId: null,
  data: {
    pv: { base: 20, perNex: 4, attribute: "vig", attributeInGain: true },
    pe: { base: 2, perNex: 2, attribute: "pre", attributeInGain: true },
    san: { base: 12, perNex: 3, attribute: null },
    proficiencies: ["armas_simples", "armas_taticas"],
    abilities: [
      { name: "Ataque Especial", description: "" },
      { name: "Poder de Classe", description: "" },
      { name: "Aumento de Atributo", description: "" },
    ],
    nexTable: [
      { nex_percentual: 5, habilidades: ["Ataque Especial (2 PE, +5)"] },
      { nex_percentual: 15, habilidades: ["Poder de combatente"] },
      { nex_percentual: 20, habilidades: ["Aumento de atributo"] },
      { nex_percentual: 30, habilidades: ["Poder de combatente"] },
    ],
  },
};

const nex = (value: number, level: number): CatalogEntry => ({
  id: `nex-${value}`,
  kind: "nex",
  slug: `nex-${value}`,
  name: `${value}%`,
  source: "base",
  ownerId: null,
  campaignId: null,
  data: { nex: value, level, effortLimit: level },
});

const heavyArms: CatalogEntry = {
  id: "p1",
  kind: "power",
  slug: "armamento-pesado",
  name: "Armamento Pesado",
  source: "base",
  ownerId: null,
  campaignId: null,
  data: {
    classId: "combatente",
    kind: "classe",
    description: "Proficiência com armas pesadas. Pré-requisito: For 2.",
  },
};

const rank = (id: string, minPrestige: number): CatalogEntry => ({
  id: `rank-${id}`,
  kind: "patente",
  slug: id,
  name: id,
  source: "base",
  ownerId: null,
  campaignId: null,
  data: { order: minPrestige, minPrestige, creditLimit: "baixo", itemLimits: {} },
});

const catalog = buildOrdemCatalog([
  combatente,
  heavyArms,
  rank("recruta", 0),
  rank("operador", 20),
  nex(5, 1),
  nex(10, 2),
  nex(15, 3),
]);

function agent() {
  const data = emptyCharacterData();
  return {
    ...data,
    klass: { id: "combatente", label: "Combatente" },
    attributes: { ...data.attributes, vig: 2, pre: 1, for: 0 },
    vitals: { pv: 22, pe: 3, san: 12, pd: 0 },
  };
}

describe("character sheet rules", () => {
  it("joins the class proficiencies, the ones powers teach and the ones learned by hand", () => {
    expect(proficienciesOf(agent(), catalog)).toEqual(["armas_simples", "armas_taticas"]);
    const trained = {
      ...agent(),
      powers: [{ id: "armamento-pesado", label: "Armamento Pesado" }],
      proficiencies: ["protecoes_leves"],
    };
    expect(proficienciesOf(trained, catalog)).toEqual([
      "armas_simples",
      "armas_taticas",
      "armas_pesadas",
      "protecoes_leves",
    ]);
  });

  it("derives the maximums from the class and the NEX", () => {
    expect(maxVitals(agent(), catalog)).toEqual({ pv: 22, pe: 3, san: 12, pd: 0 });
    const veteran = { ...agent(), progression: { nex: 15 } };
    expect(maxVitals(veteran, catalog)?.pv).toBe(22 + 2 * 6);
    expect(maxVitals({ ...agent(), klass: null }, catalog)).toBeNull();
  });

  it("opens class abilities and power choices at the NEX of the class table", () => {
    const klass = catalog.findClass("combatente");
    expect(klass?.abilities.map((ability) => ability.nex)).toEqual([5, 15, 20]);
    expect(powerSlots(klass, 5)).toBe(0);
    expect(powerSlots(klass, 30)).toBe(2);

    const veteran = {
      ...agent(),
      progression: { nex: 15 },
      powers: [{ id: "poder-1", label: "Golpe Pesado", description: "Mais dano." }],
    };
    const { gains, next } = progression(veteran, catalog);
    expect(gains.map((gain) => [gain.nex, gain.name, gain.choose])).toEqual([
      [5, "Ataque Especial (2 PE, +5)", undefined],
      [15, "Golpe Pesado", undefined],
    ]);
    expect(next).toEqual({ nex: 20, names: ["Aumento de atributo"] });
    const fresh = progression({ ...veteran, powers: [] }, catalog).gains;
    expect(fresh.at(-1)).toMatchObject({ name: "Poder de combatente", choose: "poder" });
  });

  it("spends temporary points first and keeps the max edit as a bonus", () => {
    const shielded = setTempVital(agent(), "pv", 5);
    const hit = adjustVital(shielded, "pv", -7, 22);
    expect(hit.tempVitals.pv).toBe(0);
    expect(hit.vitals.pv).toBe(20);
    const tougher = setVitalMax(agent(), "pv", 30, 22);
    expect(tougher.vitalBonus.pv).toBe(8);
    expect(maxVitals(tougher, catalog)?.pv).toBe(30);
    expect(setVitalMax(agent(), "pv", 10, 22).vitals.pv).toBe(10);
    const typedDown = setVital(shielded, "pv", 19, 22);
    expect([typedDown.vitals.pv, typedDown.tempVitals.pv]).toEqual([22, 2]);
  });
});

describe("picking from the catalog", () => {
  it("keeps the text of campaign homebrew so the sheet survives its deletion", () => {
    const base = { id: "p1", name: "Faro", imageAssetId: null, description: "Sente sangue." };
    expect(pickedRef({ ...base, source: "campanha" })).toEqual({
      id: "p1",
      label: "Faro",
      description: "Sente sangue.",
    });
    expect(pickedRef({ ...base, source: "base" })).toEqual({ id: "p1", label: "Faro" });
  });
});

describe("rolling an attribute", () => {
  it("rolls as many d20 as the attribute and keeps the best", () => {
    const data = emptyCharacterData();
    data.attributes.agi = 3;
    expect(attributeTest(data, "agi")).toEqual({
      sides: 20,
      count: 3,
      modifier: 0,
      mode: "keep-highest",
      label: "Agilidade",
    });
  });

  it("rolls two and keeps the worst when the attribute is zero", () => {
    const data = emptyCharacterData();
    data.attributes.pre = 0;
    expect(attributeTest(data, "pre")).toMatchObject({ count: 2, mode: "keep-lowest" });
  });
});
