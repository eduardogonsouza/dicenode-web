import { describe, expect, it, test } from "vitest";
import type { CatalogEntry } from "@/types/ordem";
import { brewsOf } from "@/utils/campaigns/homebrew/brews";
import { factsOf, longTexts } from "@/utils/campaigns/homebrew/brews/fields";
import { facetValues } from "@/utils/catalog/facets";
import { CATALOGS } from "@/utils/catalog/systems";
import { EMPTY_CATALOG } from "@/utils/ordem/catalog";
import { SURVIVAL_SYSTEM } from "@/utils/systems/systems";
import { normalizeSurvivalSheet } from "@/utils/systems/survival/schema";
import { ARCHETYPES } from "@/utils/systems/survival/texts";

interface BookEntry {
  slug: string;
  name: string;
  source?: string;
  data: CatalogEntry["data"];
}

const files = import.meta.glob<BookEntry[]>(
  "../../../../../../dicenode-api/database/content/sobrevivencia-zumbi/*.json",
  { eager: true, import: "default" },
);
const { brews } = brewsOf(SURVIVAL_SYSTEM)!;

const entry = (kind: string, { name, slug, source = "DiceNode", data }: BookEntry) => ({
  id: `${kind}-${slug}`,
  kind,
  slug,
  name,
  source,
  ownerId: null,
  campaignId: null,
  draft: false,
  data,
});
const book = Object.entries(files).flatMap(([path, entries]) =>
  entries.map((item) => entry(path.replace(/^.*\/|\.json$/g, ""), item)),
);
const ofKind = (kind: string) => book.filter((item) => item.kind === kind);

describe("filtros do Catálogo de Zumbi", () => {
  const facetOf = (kind: string, key: string) =>
    CATALOGS[SURVIVAL_SYSTEM].kinds(true).find((spec) => spec.kind === kind)!.facets!(
      EMPTY_CATALOG,
    ).find((facet) => facet.key === key)!;
  const written = (kind: string, data: CatalogEntry["data"]) =>
    entry(kind, { name: "Teste", slug: "teste", data });

  it("mostra as opções na ordem do formulário e pelo nome da perícia", () => {
    const severities = ["Mortal", "Leve", "Grave"].map((severity) =>
      written("injury", { severity }),
    );
    expect(facetValues(severities, facetOf("injury", "gravidade"))).toEqual([
      "Leve",
      "Grave",
      "Mortal",
    ]);
    expect(facetOf("weapon", "pericia").labelOf("pontaria")).toBe("Pontaria");
  });

  it("o antecedente aparece nas duas perícias, e o que não tem perícia fica de fora", () => {
    const both = written("background", { skills: ["vigor", "briga"] });
    expect(facetOf("background", "pericias").valueOf(both)).toEqual(["vigor", "briga"]);
    expect(facetOf("item", "pericia").valueOf(written("item", { skill: "" }))).toBeNull();
    expect(facetOf("item", "pericia").valueOf(written("item", {}))).toBeNull();
  });

  it("vírgula no nome do arquétipo não quebra o endereço", () => {
    const facet = facetOf("trail", "arquetipo");
    const value = facet.valueOf(written("trail", { archetype: "Guia, mas cansada" }));
    expect(value).not.toContain(",");
    expect(facet.labelOf(String(value))).toBe("Guia, mas cansada");
  });
});

test.skipIf(book.length === 0)("toda entrada do livro de Zumbi abre, compara e copia", () => {
  for (const item of book) {
    const brew = brews.find(({ kind }) => kind === item.kind)!;
    expect(brew.book, item.slug).toBe(SURVIVAL_SYSTEM);
    expect(longTexts(brew, item)[0], item.slug).toBeTruthy();
    const copy = brew.write(brew.copy(item));
    expect(copy.name).toBe(item.name);
    const copied = { ...item, data: copy.data };
    expect(Object.fromEntries(factsOf(brew, copied)), item.slug).toMatchObject(
      Object.fromEntries(factsOf(brew, item)),
    );
    expect(longTexts(brew, copied), item.slug).toEqual(longTexts(brew, item));
  }
});

test.skipIf(book.length === 0)("arquétipos e armas do livro são os mesmos da ficha", () => {
  expect(
    ofKind("class")
      .map(({ name, data }) => `${name} ${String(data.skill)}`)
      .toSorted(),
  ).toEqual(ARCHETYPES.map(({ label, skill }) => `${label} ${skill}`).toSorted());
  for (const { name, data } of ofKind("weapon")) {
    const { skill, bonus, damage } = data;
    const weapon = { id: name, name, skill, bonus, damage, range: "", text: "" };
    expect(normalizeSurvivalSheet({ weapons: [weapon] }).data.weapons).toEqual([weapon]);
  }
});
