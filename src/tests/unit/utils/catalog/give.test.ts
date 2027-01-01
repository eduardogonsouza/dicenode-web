import { describe, expect, it } from "vitest";
import { giveEntry } from "@/utils/catalog/give";
import { emptyCharacterData } from "@/utils/characters/normalize";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";

const entry = (kind: string, slug: string, data: Record<string, unknown> = {}) => ({
  id: slug,
  ownerId: null,
  campaignId: null,
  kind,
  slug,
  name: slug,
  source: "base",
  data,
});

const vitals = { pv: { base: 20 }, pe: { base: 2 }, san: { base: 12 } };
const combatente = entry("class", "combatente", { ...vitals, proficiencies: ["simples"] });
const luz = entry("ritual", "luz", { circle: 1, element: "energia" });
const portal = entry("ritual", "portal", { circle: 4, element: "energia" });
const faca = entry("weapon", "faca", { proficiency: "simples", damage: "1d4" });
const fuzil = entry("weapon", "fuzil", { proficiency: "taticas", damage: "2d8" });
const lanterna = entry("item", "lanterna");
const abalado = entry("condition", "abalado");
const golpe = entry("power", "golpe", { classId: "combatente" });
const camuflar = entry("power", "camuflar", { classId: "ocultista" });
const origem = entry("origin", "militar");
const book = [combatente, luz, portal, faca, fuzil, lanterna, abalado, golpe, camuflar, origem];
const catalog = buildOrdemCatalog(book);
const agent = { ...emptyCharacterData(), klass: { id: "combatente", label: "Combatente" } };

const give = (item: (typeof book)[number], data = agent) => {
  const result = giveEntry(data, item, catalog);
  if (!result.ok) throw new Error(result.reason);
  return result.data;
};

describe("dar uma entrada do catálogo a uma ficha", () => {
  it("põe a arma no inventário e nos ataques", () => {
    const armed = give(faca);
    expect(armed.inventory.items.map(({ name }) => name)).toEqual(["faca"]);
    expect(armed.attacks.map(({ name }) => name)).toEqual(["faca"]);
  });
});
