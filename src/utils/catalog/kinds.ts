import {
  IconBackpack,
  IconBolt,
  IconBook,
  IconFingerprint,
  IconHeartbeat,
  IconMilitaryRank,
  IconPentagram,
  IconRoute,
  IconSword,
  IconSwords,
  IconTool,
  type Icon,
} from "@tabler/icons-react";
import { campaignUnit } from "@/utils/campaigns/resource";
import { elementLabel, elements } from "@/utils/ordem/skills";
import type { CatalogEntry, OrdemCatalog, OriginDef } from "@/types/ordem";
import {
  bookLabel,
  categoryLabel,
  CIRCLE_COST,
  circleLabel,
  conditionGroupLabel,
  gripLabel,
  humanize,
  itemKindLabel,
  powerClassLabel,
  powerClassOf,
  proficiencyLabel,
  purposeLabel,
  readDetails,
  sentence,
  upgradeTargetLabel,
  upgradeTypeLabel,
  WEAPON_OPTIONS,
} from "./details";
import type { Facet } from "./facets";
import { costLabel, powerCost, type PowerCost } from "./powerCost";

export interface ResultLine {
  element: string | null;
  parts: string[];
}

export type CatalogFacet = Facet<CatalogEntry> & {
  label: string;
  element?: boolean;
};

type EntryRead<T> = (entry: CatalogEntry, catalog: OrdemCatalog) => T;

export interface KindSpec {
  kind: string;
  path: string;
  label: string;
  icon: Icon;
  singular: string;
  order?: EntryRead<number>;
  texts?: EntryRead<string[]>;
  line?: (entry: CatalogEntry, catalog: OrdemCatalog, unit?: string) => ResultLine;
  facets?: (
    catalog: OrdemCatalog,
    unit?: string,
    entries?: readonly CatalogEntry[],
  ) => CatalogFacet[];
  cost?: boolean;
}

const ELEMENT_ORDER = [...elements.map((element) => element.value), "varia"];

const elementName = (value: string) => elementLabel(value) ?? "Varia";

const lineOf = (parts: Array<string | null | undefined>, element: string | null = null) => ({
  element,
  parts: parts.filter((part): part is string => Boolean(part)),
});

const valuesOf = (options: ReadonlyArray<{ value: string }>) =>
  options.map((option) => option.value);

const grantedPowers = (origin: OriginDef, catalog: OrdemCatalog) =>
  origin.grants.flatMap((grant) =>
    grant.kind === "power" ? (catalog.findPower(grant.powerId) ?? []) : [],
  );

export function costOf(entry: CatalogEntry, catalog: OrdemCatalog): PowerCost | null {
  const power = catalog.findPower(entry.slug);
  return power ? powerCost([power.description, ...power.rules], power.cost) : null;
}

export function costText(cost: PowerCost, unit = campaignUnit(null)): string {
  return cost.written ?? costLabel(cost).replace(cost.unit, unit);
}

export const KINDS: readonly KindSpec[] = [
  {
    kind: "origin",
    path: "origens",
    label: "Origens",
    icon: IconFingerprint,
    singular: "Origem",
    texts: (entry, catalog) => {
      const origin = catalog.findOrigin(entry.slug);
      return origin
        ? [
            origin.description,
            ...grantedPowers(origin, catalog).flatMap((power) => [power.name, power.description]),
          ]
        : [];
    },
    line: (entry) => lineOf([bookLabel(entry.source)]),
    facets: () => [
      { key: "livro", label: "Livro", valueOf: (entry) => entry.source, labelOf: bookLabel },
    ],
  },
  {
    kind: "class",
    path: "classes",
    label: "Classes",
    icon: IconSwords,
    singular: "Classe",
    texts: (entry, catalog) => {
      const klass = catalog.findClass(entry.slug);
      return klass
        ? [
            klass.tagline,
            ...klass.paragraphs,
            ...klass.abilities.flatMap((ability) => [ability.name, ability.description]),
          ]
        : [];
    },
  },
  {
    kind: "trail",
    path: "trilhas",
    label: "Trilhas",
    icon: IconRoute,
    singular: "Trilha",
    texts: (entry, catalog) => {
      const trail = catalog.findTrail(entry.slug);
      return trail
        ? [
            trail.description,
            readDetails(entry).requirements,
            ...trail.abilities.flatMap((ability) => [ability.name, ability.description]),
          ]
        : [];
    },
    line: (entry, catalog) =>
      lineOf([catalog.findClass(catalog.findTrail(entry.slug)?.classId)?.name]),
    facets: (catalog) => [
      {
        key: "classe",
        label: "Classe",
        valueOf: (entry) => catalog.findTrail(entry.slug)?.classId ?? null,
        labelOf: (value) => catalog.findClass(value)?.name ?? humanize(value),
        order: catalog.classes.map((klass) => klass.id),
      },
    ],
  },
  {
    kind: "power",
    path: "poderes",
    label: "Poderes",
    icon: IconBolt,
    singular: "Poder",
    cost: true,
    texts: (entry, catalog) => {
      const power = catalog.findPower(entry.slug);
      return power ? [power.description, power.prerequisites, ...power.rules] : [];
    },
    line: (entry, catalog, unit) => {
      const power = catalog.findPower(entry.slug);
      const cost = costOf(entry, catalog);
      return lineOf([
        power && powerClassLabel(powerClassOf(power, catalog), catalog),
        cost && costText(cost, unit),
      ]);
    },
    facets: (catalog) => [
      {
        key: "classe",
        label: "Classe",
        valueOf: (entry) => {
          const power = catalog.findPower(entry.slug);
          return power ? powerClassOf(power, catalog) : null;
        },
        labelOf: (value) => powerClassLabel(value, catalog),
        order: [...catalog.classes.map((klass) => klass.id), "geral", "origem"],
      },
      {
        key: "pre",
        label: "Pré-requisito",
        valueOf: (entry) => {
          const power = catalog.findPower(entry.slug);
          return power && !power.prerequisites ? "sem" : null;
        },
        labelOf: () => "Só os sem pré-requisito",
      },
    ],
  },
  {
    kind: "patente",
    path: "patentes",
    label: "Patentes",
    icon: IconMilitaryRank,
    singular: "Patente",
    line: (entry, catalog) => lineOf([`${catalog.findPatente(entry.slug)?.minPrestige ?? 0} PP`]),
    order: (entry, catalog) => catalog.findPatente(entry.slug)?.order ?? 0,
  },
  {
    kind: "weapon",
    path: "armas",
    label: "Armas",
    icon: IconSword,
    singular: "Arma",
    texts: (entry, catalog) => [catalog.findWeapon(entry.slug)?.note ?? ""],
    line: (entry, catalog) => {
      const weapon = catalog.findWeapon(entry.slug);
      return weapon
        ? lineOf([
            weapon.damage,
            `crítico ${weapon.critical}`,
            `categoria ${categoryLabel(weapon.category)}`,
          ])
        : lineOf([]);
    },
    facets: (catalog) => [
      {
        key: "prof",
        label: "Proficiência",
        valueOf: (entry) => catalog.findWeapon(entry.slug)?.proficiency ?? null,
        labelOf: proficiencyLabel,
        order: valuesOf(WEAPON_OPTIONS.proficiency),
      },
      {
        key: "tipo",
        label: "Tipo",
        valueOf: (entry) => catalog.findWeapon(entry.slug)?.purpose ?? null,
        labelOf: purposeLabel,
        order: valuesOf(WEAPON_OPTIONS.purpose),
      },
      {
        key: "mao",
        label: "Empunhadura",
        valueOf: (entry) => catalog.findWeapon(entry.slug)?.grip ?? null,
        labelOf: gripLabel,
        order: valuesOf(WEAPON_OPTIONS.grip),
      },
      {
        key: "cat",
        label: "Categoria",
        valueOf: (entry) => {
          const weapon = catalog.findWeapon(entry.slug);
          return weapon ? String(weapon.category) : null;
        },
        labelOf: (value) => categoryLabel(Number(value)),
        order: ["0", "1", "2", "3", "4"],
      },
    ],
  },
  {
    kind: "ritual",
    path: "rituais",
    label: "Rituais",
    icon: IconPentagram,
    singular: "Ritual",
    order: (entry, catalog) => catalog.findRitual(entry.slug)?.circle ?? 0,
    texts: (entry, catalog) => {
      const ritual = catalog.findRitual(entry.slug);
      return ritual ? [ritual.description, ...ritual.upgrades] : [];
    },
    line: (entry, catalog, unit = campaignUnit(null)) => {
      const ritual = catalog.findRitual(entry.slug);
      return ritual
        ? lineOf(
            [circleLabel(ritual.circle), `${CIRCLE_COST[ritual.circle] ?? "?"} ${unit}`],
            ritual.element || "varia",
          )
        : lineOf([]);
    },
    facets: (catalog, unit = campaignUnit(null)) => [
      {
        key: "elemento",
        label: "Elemento",
        element: true,
        valueOf: (entry) => {
          const ritual = catalog.findRitual(entry.slug);
          return ritual ? ritual.element || "varia" : null;
        },
        labelOf: elementName,
        order: ELEMENT_ORDER,
      },
      {
        key: "circulo",
        label: "Círculo",
        valueOf: (entry) => {
          const ritual = catalog.findRitual(entry.slug);
          return ritual ? String(ritual.circle) : null;
        },
        labelOf: (value) => `${value}º · ${CIRCLE_COST[Number(value)] ?? "?"} ${unit}`,
        order: ["1", "2", "3", "4"],
      },
      {
        key: "exec",
        label: "Execução",
        valueOf: (entry) => catalog.findRitual(entry.slug)?.execution || null,
        labelOf: sentence,
      },
    ],
  },
  {
    kind: "upgrade",
    path: "melhorias",
    label: "Melhorias",
    icon: IconTool,
    singular: "Melhoria",
    texts: (entry, catalog) => [catalog.findUpgrade(entry.slug)?.description ?? ""],
    line: (entry, catalog) => {
      const upgrade = catalog.findUpgrade(entry.slug);
      return upgrade
        ? lineOf(
            [upgradeTypeLabel(upgrade.type), upgradeTargetLabel(upgrade.target)],
            upgrade.type === "maldicao" ? upgrade.element || "varia" : null,
          )
        : lineOf([]);
    },
    facets: (catalog) => [
      {
        key: "tipo",
        label: "Tipo",
        valueOf: (entry) => catalog.findUpgrade(entry.slug)?.type ?? null,
        labelOf: upgradeTypeLabel,
        order: ["modificacao", "maldicao"],
      },
      {
        key: "para",
        label: "Para",
        valueOf: (entry) => catalog.findUpgrade(entry.slug)?.target ?? null,
        labelOf: upgradeTargetLabel,
        order: ["arma", "municao", "protecao", "acessorio"],
      },
      {
        key: "elemento",
        label: "Elemento",
        element: true,
        valueOf: (entry) => {
          const upgrade = catalog.findUpgrade(entry.slug);
          return upgrade?.type === "maldicao" ? upgrade.element || "varia" : null;
        },
        labelOf: elementName,
        order: ELEMENT_ORDER,
      },
    ],
  },
  {
    kind: "condition",
    path: "condicoes",
    label: "Condições",
    icon: IconHeartbeat,
    singular: "Condição",
    texts: (entry, catalog) => [catalog.findCondition(entry.slug)?.description ?? ""],
    line: (entry, catalog) =>
      lineOf([conditionGroupLabel(catalog.findCondition(entry.slug)?.group ?? "")]),
    facets: (catalog) => [
      {
        key: "grupo",
        label: "Grupo",
        valueOf: (entry) => {
          const condition = catalog.findCondition(entry.slug);
          return condition ? condition.group || "outras" : null;
        },
        labelOf: (value) => conditionGroupLabel(value) ?? "Outras",
      },
    ],
  },
  { kind: "rules", path: "regras", label: "Regras", icon: IconBook, singular: "Regra" },
];

const ITEM_KIND: KindSpec = {
  kind: "item",
  path: "itens",
  label: "Itens",
  icon: IconBackpack,
  singular: "Item",
  texts: (entry, catalog) => [
    catalog.items.find((item) => item.id === entry.slug)?.description ?? "",
  ],
  line: (entry, catalog) => {
    const item = catalog.items.find((candidate) => candidate.id === entry.slug);
    return item
      ? lineOf([
          itemKindLabel(item.itemKind),
          `categoria ${categoryLabel(item.category)}`,
          `${item.slots} ${item.slots === 1 ? "espaço" : "espaços"}`,
          item.defense ? `Defesa +${item.defense}` : null,
        ])
      : lineOf([]);
  },
};

export const KIND_GROUPS: { label: string; kinds: string[] }[] = [
  { label: "Personagem", kinds: ["origin", "class", "trail", "power", "patente"] },
  { label: "Equipamento", kinds: ["weapon", "item", "upgrade"] },
  { label: "Paranormal", kinds: ["ritual"] },
  { label: "Consulta", kinds: ["condition", "rules"] },
];

export function kindsFor(withCampaign: boolean): readonly KindSpec[] {
  if (!withCampaign) return KINDS;
  const afterWeapons = KINDS.findIndex((kind) => kind.kind === "weapon") + 1;
  return [...KINDS.slice(0, afterWeapons), ITEM_KIND, ...KINDS.slice(afterWeapons)];
}

export function kindOf(path: string | undefined, withCampaign = false): KindSpec {
  const kinds = kindsFor(withCampaign);
  return kinds.find((kind) => kind.path === path) ?? (kinds[0] as KindSpec);
}
