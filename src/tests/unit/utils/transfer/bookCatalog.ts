import { buildOrdemCatalog } from "@/utils/ordem/catalog";

export const entry = (
  kind: string,
  slug: string,
  name: string,
  data: Record<string, unknown> = {},
) => ({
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

export const catalog = buildOrdemCatalog([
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
  entry("origin", "policial", "Policial", {
    description: "Texto do livro sobre a origem.",
    grants: [{ kind: "skill-trained", skill: "pontaria" }],
  }),
  entry("power", "artista-marcial", "Artista Marcial", { classId: "combatente" }),
  entry("ritual", "decadencia", "Decadência", { circle: 1, element: "morte" }),
  entry("weapon", "pistola", "Pistola", {
    damage: "1d12",
    critical: "18",
    category: 1,
    slots: 1,
    purpose: "fogo",
  }),
]);
