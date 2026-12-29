import type { CatalogEntry, ItemDef, OrdemCatalog, RitualDef, WeaponDef } from "@/types/ordem";
import {
  categoryLabel,
  gripLabel,
  humanize,
  itemKindLabel,
  proficiencyLabel,
  purposeLabel,
  sentence,
} from "@/utils/catalog/details";

export type CatalogFact = readonly [label: string, value: string | number | undefined];

export function weaponFacts(weapon: WeaponDef): CatalogFact[] {
  return [
    ["Dano", `${weapon.damage} ${humanize(weapon.damageType)}`],
    ["Crítico", weapon.critical],
    ["Alcance", weapon.range && sentence(humanize(weapon.range))],
    ["Proficiência", proficiencyLabel(weapon.proficiency)],
    ["Empunhadura", gripLabel(weapon.grip)],
    ["Uso", purposeLabel(weapon.purpose)],
    ["Categoria", categoryLabel(weapon.category)],
    ["Espaços", weapon.slots],
  ];
}

export function itemFacts(item: ItemDef): CatalogFact[] {
  return [
    ["Tipo", itemKindLabel(item.itemKind)],
    ["Categoria", categoryLabel(item.category)],
    ["Espaços", item.slots],
    ["Defesa", item.defense ? `+${item.defense}` : ""],
    ["Elemento", item.element ? humanize(item.element) : ""],
  ];
}

export function ritualFacts(ritual: RitualDef): CatalogFact[] {
  return [
    ["Execução", sentence(ritual.execution)],
    ["Alcance", sentence(ritual.range)],
    ["Alvo", sentence(ritual.target)],
    ["Duração", sentence(ritual.duration)],
    ["Resistência", sentence(ritual.resistance)],
  ];
}

function factsOf(entry: CatalogEntry, catalog: OrdemCatalog): CatalogFact[] {
  if (entry.kind === "weapon") {
    const weapon = catalog.findWeapon(entry.slug);
    return weapon ? weaponFacts(weapon) : [];
  }
  if (entry.kind === "ritual") {
    const ritual = catalog.findRitual(entry.slug);
    return ritual
      ? [
          ["Círculo", `${ritual.circle}º`],
          ["Elemento", sentence(humanize(ritual.element))],
          ...ritualFacts(ritual),
        ]
      : [];
  }
  if (entry.kind === "item") {
    const item = catalog.items.find((candidate) => candidate.id === entry.slug);
    return item ? itemFacts(item) : [];
  }
  return [];
}

const shown = (value: CatalogFact[1]) => (value === undefined || value === "" ? "—" : `${value}`);

export function compareFacts(first: CatalogEntry, second: CatalogEntry, catalog: OrdemCatalog) {
  const others = new Map(factsOf(second, catalog));
  return factsOf(first, catalog)
    .map(([label, value]) => ({
      label,
      first: shown(value),
      second: shown(others.get(label)),
    }))
    .filter((row) => row.first !== "—" || row.second !== "—")
    .map((row) => ({ ...row, differs: row.first !== row.second }));
}
