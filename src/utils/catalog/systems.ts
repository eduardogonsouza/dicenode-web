import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import { BREWS } from "@/utils/campaigns/homebrew/brews";
import type { Brew } from "@/utils/campaigns/homebrew/brews/brew";
import { factsOf, longTexts } from "@/utils/campaigns/homebrew/brews/fields";
import { sameText } from "@/utils/search";
import type { SystemSlug } from "@/utils/systems/systems";
import { ordemFacts, type CatalogFact } from "./facts";
import { fantasyFacts, FANTASY_KINDS } from "./fantasyKinds";
import { KIND_GROUPS, kindsFor, type CatalogFacet, type KindSpec } from "./kinds";

export interface CatalogSystem {
  kinds: (withCampaign: boolean) => readonly KindSpec[];
  groups: readonly { label: string; kinds: readonly string[] }[];
  bookKinds: readonly string[];
  oneKindAtATime: boolean;
  showsEmptyKinds: boolean;
  needsCampaign: boolean;
  search: string;
  empty: string;
  facts: (entry: CatalogEntry, catalog: OrdemCatalog) => readonly CatalogFact[];
}

const SHORT_LINE = 2;
const NOTHING_HERE = "Ainda não há nada nesta parte do catálogo.";
const SEARCH = "Busque pelo nome ou pelo texto…";

const brewFacts = (brews: readonly Brew[]) => (entry: CatalogEntry) => {
  const brew = brews.find(({ kind }) => kind === entry.kind);
  return brew ? factsOf(brew, entry) : [];
};

function specsOf(
  { brews }: { brews: readonly Brew[] },
  labels: Readonly<Record<string, string>>,
  facets: Readonly<Record<string, KindSpec["facets"]>> = {},
): readonly KindSpec[] {
  return brews
    .filter(({ kind }) => kind in labels)
    .map((brew) => ({
      kind: brew.kind,
      path: brew.path,
      label: labels[brew.kind] ?? brew.singular,
      singular: brew.singular,
      icon: brew.icon,
      line: (entry) => ({
        element: null,
        parts: factsOf(brew, entry)
          .slice(0, SHORT_LINE)
          .map(([label, value]) =>
            Number.isNaN(Number(value)) ? String(value) : `${label} ${value}`,
          ),
      }),
      texts: (entry) => longTexts(brew, entry),
      facets: facets[brew.kind],
    }));
}

const typeOf = ({ data }: CatalogEntry) => (typeof data.type === "string" ? data.type.trim() : "");

function typeFacet(entries: readonly CatalogEntry[]): CatalogFacet {
  const names = entries
    .map(typeOf)
    .filter(
      (name, index, all) => name && all.findIndex((other) => sameText(other, name)) === index,
    );
  const inAddress = (name: string) => name.replaceAll(",", ";");
  return {
    key: "tipo",
    label: "Tipo",
    valueOf: (entry) => {
      const name = names.find((known) => sameText(known, typeOf(entry)));
      return name ? inAddress(name) : null;
    },
    labelOf: (value) => names.find((name) => inAddress(name) === value) ?? value,
  };
}

const fantasyKinds = [
  ...FANTASY_KINDS,
  ...specsOf(BREWS["fantasia-5e"], { upgrade: "Melhorias", subclass: "Subclasses" }),
];
const survivalKinds = specsOf(BREWS["sobrevivencia-zumbi"], {
  weapon: "Armas",
  item: "Equipamentos",
  upgrade: "Melhorias",
  feat: "Talentos",
  background: "Antecedentes",
  class: "Arquétipos",
  trail: "Caminhos",
  condition: "Condições",
  injury: "Ferimentos",
});
const freeKinds = specsOf(
  BREWS.livre,
  { custom: "Criações", condition: "Condições" },
  { custom: (_, __, entries = []) => [typeFacet(entries)] },
);

const fantasyBrewFacts = brewFacts(BREWS["fantasia-5e"].brews);

export const CATALOGS: Record<SystemSlug, CatalogSystem> = {
  "ordem-paranormal": {
    kinds: kindsFor,
    groups: KIND_GROUPS,
    bookKinds: [],
    oneKindAtATime: false,
    showsEmptyKinds: true,
    needsCampaign: false,
    search: "Busque uma regra, ritual, item…",
    empty: NOTHING_HERE,
    facts: ordemFacts,
  },
  "fantasia-5e": {
    kinds: () => fantasyKinds,
    groups: [
      { label: "Personagem", kinds: ["class", "subclass", "species", "background", "feat"] },
      { label: "Equipamento", kinds: ["weapon", "item", "upgrade"] },
      { label: "Magia", kinds: ["spell"] },
      { label: "Bestiário", kinds: ["monster"] },
      { label: "Consulta", kinds: ["condition"] },
    ],
    bookKinds: FANTASY_KINDS.map(({ kind }) => kind),
    oneKindAtATime: true,
    showsEmptyKinds: false,
    needsCampaign: false,
    search: SEARCH,
    empty: NOTHING_HERE,
    facts: (entry) => fantasyFacts(entry) ?? fantasyBrewFacts(entry),
  },
  "sobrevivencia-zumbi": {
    kinds: () => survivalKinds,
    groups: [
      { label: "Pessoa", kinds: ["class", "trail", "background", "feat"] },
      { label: "Equipamento", kinds: ["weapon", "item", "upgrade"] },
      { label: "Consulta", kinds: ["condition", "injury"] },
    ],
    bookKinds: [],
    oneKindAtATime: false,
    showsEmptyKinds: false,
    needsCampaign: false,
    search: SEARCH,
    empty: NOTHING_HERE,
    facts: brewFacts(BREWS["sobrevivencia-zumbi"].brews),
  },
  livre: {
    kinds: () => freeKinds,
    groups: [{ label: "Deste sistema", kinds: ["custom", "condition"] }],
    bookKinds: [],
    oneKindAtATime: false,
    showsEmptyKinds: false,
    needsCampaign: true,
    search: SEARCH,
    empty: "Nada criado ainda.",
    facts: brewFacts(BREWS.livre.brews),
  },
};

export function shownKinds(
  system: CatalogSystem,
  withCampaign: boolean,
  entries: readonly CatalogEntry[],
): readonly KindSpec[] {
  const kinds = system.kinds(withCampaign);
  if (system.showsEmptyKinds) return kinds;
  return kinds.filter(
    ({ kind }) => system.bookKinds.includes(kind) || entries.some((entry) => entry.kind === kind),
  );
}
