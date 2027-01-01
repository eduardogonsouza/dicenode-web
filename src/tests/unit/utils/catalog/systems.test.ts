import { describe, expect, it } from "vitest";
import { BREWS } from "@/utils/campaigns/homebrew/brews";
import { factsOf } from "@/utils/campaigns/homebrew/brews/fields";
import { facetValues } from "@/utils/catalog/facets";
import { compareFacts } from "@/utils/catalog/facts";
import { CATALOGS, shownKinds } from "@/utils/catalog/systems";
import { EMPTY_CATALOG } from "@/utils/ordem/catalog";
import { raritiesOf } from "@/utils/systems/fantasy/book";
import type { SystemSlug } from "@/utils/systems/systems";
import type { CatalogEntry } from "@/types/ordem";

const entry = (kind: string, name: string, data: CatalogEntry["data"]): CatalogEntry => ({
  id: name,
  slug: name,
  source: "campanha",
  ownerId: null,
  campaignId: "c1",
  draft: false,
  kind,
  name,
  data,
});

const systems = Object.keys(CATALOGS) as SystemSlug[];

describe("tabela do Catálogo", () => {
  it.each(systems)("%s: cada tipo tem um caminho só dele e está em um grupo", (slug) => {
    const { kinds, groups } = CATALOGS[slug];
    const specs = kinds(true);
    expect(new Set(specs.map(({ path }) => path)).size).toBe(specs.length);
    expect(groups.flatMap((group) => group.kinds).toSorted()).toEqual(
      specs.map(({ kind }) => kind).toSorted(),
    );
  });

  it.each(systems)("%s: todo tipo do Homebrew abre no mesmo caminho", (slug) => {
    const paths = new Map(CATALOGS[slug].kinds(true).map(({ kind, path }) => [kind, path]));
    for (const { kind, path } of BREWS[slug].brews) expect(paths.get(kind)).toBe(path);
  });

  it("esconde o tipo que não é do livro e que a campanha não tem", () => {
    const fantasy = CATALOGS["fantasia-5e"];
    const kindsWith = (entries: CatalogEntry[]) =>
      shownKinds(fantasy, true, entries).map(({ kind }) => kind);
    expect(kindsWith([])).not.toContain("upgrade");
    expect(kindsWith([])).toContain("spell");
    expect(kindsWith([entry("upgrade", "Runa", {})])).toContain("upgrade");
    expect(shownKinds(CATALOGS.livre, true, [])).toEqual([]);
  });
});

describe("comparação pelos campos do Homebrew", () => {
  const brew = BREWS["fantasia-5e"].brews.find(({ kind }) => kind === "spell")!;
  const spell = (data: CatalogEntry["data"]) => factsOf(brew, entry("spell", "Eco", data));

  it("traz rótulo e valor do que não é texto longo", () => {
    const facts = spell({ level: 3, school: "Conjuração", ritual: true, text: "Longo", rolls: [] });
    expect(facts).toEqual([
      ["Círculo", "3º"],
      ["Escola", "Conjuração"],
      ["Pode ser ritual", "Sim"],
    ]);
  });

  it("dado quebrado vira lista vazia", () => {
    expect(spell({})).toEqual([]);
    expect(spell({ level: "x", school: 7, classes: "Mago", rolls: {} })).toEqual([]);
  });

  it("marca o que muda entre as duas", () => {
    expect(
      compareFacts(
        [["Dano", "1d6"]],
        [
          ["Dano", "1d8"],
          ["Peso", ""],
        ],
      ),
    ).toEqual([{ label: "Dano", first: "1d6", second: "1d8", differs: true }]);
    expect(compareFacts([], [["Peso", "1 kg"]])).toEqual([
      { label: "Peso", first: "—", second: "1 kg", differs: true },
    ]);
  });
});

describe("copiar do livro para o Homebrew", () => {
  const shownCopy = (kind: string, data: CatalogEntry["data"]) => {
    const brew = BREWS["fantasia-5e"].brews.find((item) => item.kind === kind)!;
    const copy = brew.write(brew.copy(entry(kind, "Do livro", data)));
    return Object.fromEntries(factsOf(brew, entry(kind, copy.name, copy.data)));
  };

  it("a armadura continua mostrando a classe de armadura e o requisito", () => {
    expect(
      shownCopy("item", {
        type: "Armadura pesada",
        armorClass: "18",
        strength: "Força 15",
        stealth: "Desvantagem",
      }),
    ).toMatchObject({
      Tipo: "Armadura pesada",
      "Classe de Armadura": "18",
      Força: "Força 15",
      Furtividade: "Desvantagem",
    });
  });

  it("o item mágico fica com a primeira raridade da lista e com quem se sintoniza", () => {
    const rarityOf = (rarity: string) => shownCopy("item", { rarity }).Raridade;
    expect(rarityOf("Incomum (+1), Raro (+2) ou Muito raro (+3)")).toBe("Incomum");
    expect(rarityOf("Varia")).toBe("Varia");
    expect(rarityOf("Artefato")).toBe("Artefato");
    expect(
      shownCopy("item", { attunement: true, attunementBy: "por um conjurador" }),
    ).toMatchObject({ "Quem se sintoniza": "por um conjurador" });
  });

  it("a arma continua mostrando maestria, peso e preço", () => {
    expect(
      shownCopy("weapon", { mastery: "Enfraquecer", weight: "1,35 kg", price: "15 PO" }),
    ).toMatchObject({ Maestria: "Enfraquecer", Peso: "1,35 kg", Preço: "15 PO" });
  });
});

describe("filtro de raridade", () => {
  it("separa a lista sem quebrar o que está entre parênteses", () => {
    expect(raritiesOf("Raro (prata ou latão), Muito raro (bronze) ou Lendário (ferro)")).toEqual([
      "Raro",
      "Muito raro",
      "Lendário",
    ]);
  });
});

describe("filtro Tipo do sistema Livre", () => {
  it("junta o mesmo tipo escrito com outra maiúscula ou sem acento", () => {
    const entries = ["Feitiço", "feitico", "Nave", "NAVE ", "Carta, rara", ""].map((type, index) =>
      entry("custom", `e${index}`, { type }),
    );
    const custom = CATALOGS.livre.kinds(true).find(({ kind }) => kind === "custom")!;
    const [facet] = custom.facets!(EMPTY_CATALOG, "", entries);
    const values = facetValues(entries, facet!);
    expect(values.map(facet!.labelOf)).toEqual(["Carta, rara", "Feitiço", "Nave"]);
    expect(values.every((value) => !value.includes(","))).toBe(true);
    expect(facet!.valueOf(entries[1]!)).toBe(facet!.valueOf(entries[0]!));
  });
});
