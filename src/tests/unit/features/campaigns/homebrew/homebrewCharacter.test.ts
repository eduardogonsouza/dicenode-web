import { describe, expect, it } from "vitest";
import { powerSlots } from "@/utils/characters/progression";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";
import type { CatalogEntry } from "@/types/ordem";
import { homebrewData, homebrewValues } from "@/utils/campaigns/homebrew/homebrew";
import { writeList } from "@/utils/campaigns/homebrew/homebrewLists";

const entry = (kind: string, name: string, data: Record<string, unknown>): CatalogEntry => ({
  id: `${kind}-1`,
  kind,
  slug: `${kind}-1`,
  name,
  source: "campanha",
  ownerId: null,
  campaignId: "c1",
  data,
});

const back = (kind: string, values: Record<string, string>) => {
  const draft = homebrewData(values);
  expect(draft.kind).toBe(kind);
  return { draft, catalog: buildOrdemCatalog([entry(kind, draft.name, draft.data)]) };
};

describe("homebrew rules", () => {
  it("writes a condition and an upgrade the catalog reads back", () => {
    const condition = back("condition", {
      variant: "condition",
      name: "Ensopado",
      group: "medo",
      description: "x",
    });
    expect(condition.catalog.conditions[0]).toMatchObject({ group: "medo", description: "x" });
    expect(homebrewValues(entry("condition", "Ensopado", condition.draft.data)).group).toBe("medo");

    const curse = back("upgrade", {
      variant: "upgrade",
      name: "Sangrenta",
      upgradeType: "maldicao",
      target: "protecao",
      element: "sangue",
    });
    expect(curse.catalog.upgrades[0]).toMatchObject({
      type: "maldicao",
      target: "protecao",
      element: "sangue",
    });
    const plain = back("upgrade", {
      variant: "upgrade",
      name: "Certeira",
      upgradeType: "modificacao",
      element: "sangue",
    });
    expect(plain.catalog.upgrades[0]?.element).toBe("");
  });

  it("gives an origin its trained skills and its power", () => {
    const { catalog } = back("origin", {
      variant: "origin",
      name: "Pescador",
      trained: writeList(["atletismo", "sobrevivencia"]),
      powerId: "origem-pescador",
    });
    expect(catalog.origins[0]?.grants).toEqual([
      { kind: "skill-trained", skill: "atletismo" },
      { kind: "skill-trained", skill: "sobrevivencia" },
      { kind: "power", powerId: "origem-pescador" },
    ]);
  });

  it("ties a trail to its class and keeps each ability's NEX", () => {
    const { catalog } = back("trail", {
      variant: "trail",
      name: "Vigia",
      classId: "class-1",
      abilities: writeList([{ name: "Olhar longe", description: "vê no escuro", nex: 10 }]),
    });
    expect(catalog.trailsForClass("class-1")[0]?.abilities[0]).toMatchObject({
      name: "Olhar longe",
      nex: 10,
    });
  });

  it("builds a class whose NEX table gives abilities and power slots", () => {
    const { catalog } = back("class", {
      variant: "class",
      name: "Faroleiro",
      pvBase: "20",
      pvPerNex: "4",
      pvAttribute: "vig",
      abilities: writeList([{ name: "Golpe do farol", description: "luz que fere" }]),
      nexTable: writeList([
        { nex: 5, gains: ["Golpe do farol"] },
        { nex: 15, gains: ["Poder de faroleiro"] },
      ]),
    });
    const klass = catalog.classes[0];
    expect(klass?.pv).toMatchObject({ base: 20, perNex: 4, attribute: "vig" });
    expect(klass?.abilities[0]?.nex).toBe(5);
    expect(powerSlots(klass ?? null, 15)).toBe(1);
  });

  it("keeps what a copied book class has beyond the form", () => {
    const book = entry("class", "Combatente", {
      tagline: "Luta",
      paragraphs: ["Um", "Dois"],
      progression: "nex",
      pv: { base: 20, perNex: 4, attribute: "vig", attributeInGain: true },
      pe: { base: 2, perNex: 2, attribute: "pre", attributeInGain: true },
      san: { base: 12, perNex: 3, attribute: null, attributeInGain: false },
      pd: { base: 6, perNex: 3, attribute: "pre", attributeInGain: true },
      skills: {
        trained: [],
        choices: [{ from: ["luta", "pontaria"], count: 1 }],
        freeBase: 1,
        freeUsesIntellect: true,
      },
      proficiencies: ["armas_simples"],
      abilities: [{ name: "Ataque Especial", description: "x", rules: ["regra"] }],
      nexTable: [{ nex_percentual: 5, habilidades: ["Ataque Especial"], limite_pe: 1 }],
    });
    const copied = homebrewData({ ...homebrewValues(book), name: "Faroleiro" });
    expect(copied.data).toMatchObject({
      pd: { base: 6 },
      skills: { choices: [{ from: ["luta", "pontaria"], count: 1 }], freeBase: 1 },
      paragraphs: ["Um", "Dois"],
      nexTable: [{ nex_percentual: 5, habilidades: ["Ataque Especial"], limite_pe: 1 }],
    });
  });

  it("lets a power belong to a class", () => {
    const { catalog } = back("power", { variant: "power", name: "Lanterna", classId: "class-1" });
    expect(catalog.powers[0]?.classId).toBe("class-1");
  });
});
