import { elements } from "@/utils/ordem/skills";
import type { CreatedValues } from "@/types/character";
import type { HomebrewKind } from "@/types/ordem";

export const VARIANT_KEY = "variant";

export const ELEMENTS = elements.map(({ value, label, color }) => ({ value, label, color }));

type ItemVariant = "geral" | "protecao" | "municao" | "amaldicoado";

const BY_VARIANT: Record<string, CreatedValues> = {
  weapon: {
    proficiency: "armas_simples",
    purpose: "corpo-a-corpo",
    grip: "uma-mao",
    damage: "1d6",
    critical: "20",
    multiplier: "2",
    damageType: "corte",
    category: "0",
    slots: "1",
  },
  geral: { category: "0", slots: "1" },
  protecao: { category: "0", slots: "2", defense: "5" },
  municao: { category: "0", slots: "1" },
  amaldicoado: { category: "2", slots: "1", element: "conhecimento" },
  power: { cost: "0" },
  ritual: {
    element: "sangue",
    circle: "1",
    execution: "Padrão",
    range: "Pessoal",
    duration: "Cena",
  },
  condition: { group: "mental", duration: "A cena" },
  upgrade: { upgradeType: "modificacao", target: "arma" },
  origin: { trained: JSON.stringify(["atletismo", "vontade"]) },
  trail: { abilities: "[]" },
  class: {
    classBase: "{}",
    pvBase: "16",
    pvPerNex: "4",
    pvAttribute: "vig",
    peBase: "2",
    pePerNex: "2",
    peAttribute: "pre",
    sanBase: "12",
    sanPerNex: "3",
    pdBase: "6",
    pdPerNex: "3",
    pdAttribute: "pre",
    freeSkills: "1",
    trained: "[]",
    proficiencies: JSON.stringify(["armas_simples"]),
    abilities: "[]",
    nexTable: JSON.stringify(blankNexTable()),
  },
};

function blankNexTable() {
  const steps = Array.from({ length: 19 }, (_, index) => (index + 1) * 5);
  return [...steps, 99].map((nex) => ({ nex, gains: [] }));
}

const FIRST_VARIANT: Record<HomebrewKind, string> = {
  weapon: "weapon",
  item: "geral",
  power: "power",
  ritual: "ritual",
  condition: "condition",
  upgrade: "upgrade",
  origin: "origin",
  class: "class",
  trail: "trail",
};

function variantOf(kind: HomebrewKind, values: CreatedValues) {
  const chosen = values[VARIANT_KEY];
  if (kind === "item") {
    return chosen && (ITEM_VARIANTS as { value: string }[]).some((item) => item.value === chosen)
      ? chosen
      : FIRST_VARIANT.item;
  }
  return FIRST_VARIANT[kind];
}

export function startingValues(kind: HomebrewKind, given: CreatedValues): CreatedValues {
  const variant = variantOf(kind, given);
  return { ...BY_VARIANT[variant], ...given, [VARIANT_KEY]: variant };
}

const KIND_NAME: Record<HomebrewKind, string> = {
  weapon: "arma",
  item: "item",
  upgrade: "melhoria",
  power: "poder",
  ritual: "ritual",
  condition: "condição",
  origin: "origem",
  class: "classe",
  trail: "trilha",
};

const FEMININE: readonly HomebrewKind[] = [
  "weapon",
  "upgrade",
  "condition",
  "origin",
  "class",
  "trail",
];

export function newEntryName(kind: HomebrewKind) {
  return `${FEMININE.includes(kind) ? "Nova" : "Novo"} ${KIND_NAME[kind]}`;
}

export function withArticle(kind: HomebrewKind) {
  return `${FEMININE.includes(kind) ? "uma" : "um"} ${KIND_NAME[kind]}`;
}

export const DAMAGE_TYPES = [
  { value: "corte", label: "Corte" },
  { value: "impacto", label: "Impacto" },
  { value: "perfuracao", label: "Perfuração" },
  { value: "balistico", label: "Balístico" },
  { value: "fogo", label: "Fogo" },
  { value: "frio", label: "Frio" },
  { value: "eletricidade", label: "Eletricidade" },
  { value: "quimico", label: "Químico" },
  { value: "mental", label: "Mental" },
  { value: "sangue", label: "Sangue" },
  { value: "morte", label: "Morte" },
  { value: "conhecimento", label: "Conhecimento" },
  { value: "energia", label: "Energia" },
  { value: "medo", label: "Medo" },
] as const;

export const CATEGORIES = ["0", "I", "II", "III", "IV"].map((label, value) => ({
  value: String(value),
  label,
}));

export const CIRCLES = [1, 2, 3, 4].map((circle) => ({
  value: String(circle),
  label: `${circle}º`,
}));

export const ITEM_VARIANTS: { value: ItemVariant; label: string }[] = [
  { value: "geral", label: "Item" },
  { value: "protecao", label: "Proteção" },
  { value: "municao", label: "Munição" },
  { value: "amaldicoado", label: "Amaldiçoado" },
];

export const UPGRADE_TYPES = [
  { value: "modificacao", label: "Modificação" },
  { value: "maldicao", label: "Maldição" },
];

export const UPGRADE_TARGETS = [
  { value: "arma", label: "Arma" },
  { value: "municao", label: "Munição" },
  { value: "protecao", label: "Proteção" },
  { value: "acessorio", label: "Acessório" },
];
