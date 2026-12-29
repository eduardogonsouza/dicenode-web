import { elementColor, elementLabel, elements } from "@/utils/ordem/skills";
import type { ArchiveEntry } from "@/types/archive";
import type { BrowseFacet, BrowseOrderOption, CreatureOrder } from "@/types/browse";

type VdBand = "ate-40" | "41-80" | "81-mais" | "sem-vd" | "sem-ficha";

const BAND_LABELS: Record<VdBand, string> = {
  "ate-40": "Até 40",
  "41-80": "41 a 80",
  "81-mais": "81 ou mais",
  "sem-vd": "Sem VD",
  "sem-ficha": "Sem ficha",
};

const NO_ELEMENT = "sem-elemento";

export const ELEMENT_FACET = "elemento";
export const THREAT_FACET = "vd";
export const TAG_FACET = "etiqueta";
export const ANY_ELEMENT = "todos";

export const ELEMENT_CHIPS = [
  { value: ANY_ELEMENT, label: "Todos" },
  ...elements,
  { value: NO_ELEMENT, label: "Sem elemento", color: "var(--text)" },
];

export const CREATURE_ORDERS: readonly BrowseOrderOption<CreatureOrder>[] = [
  { value: "vd", label: "VD" },
  { value: "nome", label: "Nome" },
];

function vdBand(entry: ArchiveEntry): VdBand {
  if (!entry.creature) return "sem-ficha";
  if (entry.vd === null) return "sem-vd";
  if (entry.vd <= 40) return "ate-40";
  return entry.vd <= 80 ? "41-80" : "81-mais";
}

export const creatureFacets: BrowseFacet<ArchiveEntry>[] = [
  {
    key: ELEMENT_FACET,
    label: "Elemento",
    valueOf: (entry) => (entry.creature ? (entry.element ?? NO_ELEMENT) : null),
    labelOf: (value) => elementLabel(value) ?? "Sem elemento",
    order: [...elements.map((element) => element.value), NO_ELEMENT],
    colorOf: (value) => (value === NO_ELEMENT ? undefined : elementColor(value)),
  },
  {
    key: THREAT_FACET,
    label: "VD",
    valueOf: vdBand,
    labelOf: (value) => BAND_LABELS[value as VdBand] ?? value,
    order: Object.keys(BAND_LABELS),
  },
  {
    key: TAG_FACET,
    label: "Etiqueta",
    valueOf: (entry) => entry.tags,
    labelOf: (value) => value,
  },
];
