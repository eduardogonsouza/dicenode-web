import { describe, expect, it } from "vitest";
import { ritualVersions } from "@/utils/characters/spending";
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

describe("gasto de PE", () => {
  it("soma o custo extra da versão e acha os dados no texto do livro", () => {
    expect(ritualVersions({ id: "decadencia", label: "Decadência" }, catalog)).toMatchObject([
      { label: "Normal", cost: 1, dice: "2d8+2" },
      { label: "Discente", cost: 3, dice: "3d8+3" },
    ]);
  });
});
