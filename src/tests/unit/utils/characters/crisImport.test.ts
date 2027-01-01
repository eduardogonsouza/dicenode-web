import { describe, expect, it } from "vitest";
import { crisSheetSchema, crisToCharacter } from "@/utils/characters/crisImport";
import { defense } from "@/utils/characters/defenses";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";

const entry = (kind: string, slug: string, name: string, data: Record<string, unknown> = {}) => ({
  id: slug,
  ownerId: null,
  campaignId: null,
  kind,
  slug,
  name,
  source: "base",
  data,
});

const vital = (base: number, perNex: number, attribute: string | null) => ({
  base,
  perNex,
  attribute,
  attributeInGain: attribute !== null,
});

const catalog = buildOrdemCatalog([
  entry("class", "combatente", "Combatente", {
    pv: vital(20, 4, "vig"),
    pe: vital(2, 2, "pre"),
    san: vital(12, 3, null),
    pd: vital(6, 3, "pre"),
  }),
  entry("trail", "aniquilador", "Aniquilador", {
    classId: "combatente",
    abilities: [{ name: "A Favorita", nex: 10 }],
  }),
  entry("trail", "medico-de-campo", "Médico de Campo", {
    classId: "combatente",
    abilities: [{ name: "Terapia", nex: 10 }],
  }),
  entry("power", "especialista-artista-marcial", "Artista Marcial", { classId: "especialista" }),
  entry("power", "combatente-artista-marcial", "Artista Marcial", { classId: "combatente" }),
  entry("power", "terapia", "Terapia", { classId: "combatente" }),
  entry("weapon", "pistola", "Pistola", { damage: "1d12", critical: "18", category: 1, slots: 1 }),
  entry("upgrade", "calibre-grosso", "Calibre Grosso", {
    target: "arma",
    description: "Mais dano.",
  }),
  entry("patente", "recruta", "Recruta", { order: 1, minPrestige: 0 }),
  entry("patente", "operador", "Operador", { order: 2, minPrestige: 20 }),
]);

const convert = (sheet: object) => crisToCharacter(crisSheetSchema.parse(sheet), catalog);

describe("importação do C.R.I.S.", () => {
  it("chega à mesma Defesa do C.R.I.S. sem contar a proteção duas vezes", () => {
    const { data } = convert({
      attributes: { dex: 2 },
      protectionDefense: 5,
      bonusDefense: 3,
      inventory: [{ name: "Colete", itemType: "protection", defense: 5, equipped: true }],
    });
    expect(defense(data)).toBe(20);
    expect(data.defenses.bonus).toBe(3);
  });
});
