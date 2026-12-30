import { newAttack } from "@/utils/archive/creatureData";
import {
  CATEGORIES,
  CIRCLES,
  DAMAGE_TYPES,
  ELEMENTS,
  VARIANT_KEY,
} from "@/utils/campaigns/homebrew/homebrewDefaults";
import { WEAPON_OPTIONS } from "@/utils/catalog/details";
import { attributes, skills } from "@/utils/ordem/skills";
import { createId } from "@/utils/id";
import type {
  CreatedValues,
  InventoryItem,
  ItemKind,
  RitualRef,
  SheetAttack,
} from "@/types/character";
import type { AttributeKey, UpgradeTarget } from "@/types/ordem";
import {
  readCount,
  readUpgrades,
  type CreateField,
  type CreateVariant,
} from "@/components/CreateForm";
import type { WeaponEffect } from "@/utils/characters/weaponBoost";
import { leastQuantity, MAX_BOOST, MIN_ITEM_SLOTS } from "./normalize";
import { ATTACK_SKILLS } from "./sheet";

const DICE = ["1d4", "1d6", "1d8", "1d10", "1d12", "2d6", "2d8", "2d10"];
const MULTIPLIERS = ["2", "3", "4"];
const EXECUTIONS = ["Padrão", "Movimento", "Completa", "Reação", "Livre"];
const RITUAL_RANGES = ["Pessoal", "Toque", "Curto", "Médio", "Longo", "Extremo"];

const SKILL_OPTIONS = [
  { value: "", label: "Nenhuma" },
  ...skills
    .filter((skill) => (ATTACK_SKILLS as readonly string[]).includes(skill.key))
    .map((skill) => ({ value: skill.key, label: skill.label })),
];

const ATTRIBUTE_OPTIONS = [
  { value: "", label: "Nenhum" },
  ...attributes.map((attribute) => ({ value: attribute.key, label: attribute.label })),
];

const isAttribute = (value: string | undefined): value is AttributeKey =>
  attributes.some((attribute) => attribute.key === value);

const name: CreateField = { name: "name", label: "Nome", required: true };
const category: CreateField = {
  name: "category",
  label: "Categoria",
  initial: "0",
  choices: CATEGORIES,
};
const slots: CreateField = {
  name: "slots",
  label: "Espaços",
  initial: "1",
  count: { min: MIN_ITEM_SLOTS, max: 10 },
};
const quantity: CreateField = {
  name: "quantity",
  label: "Quantidade",
  initial: "1",
  count: { min: 1, max: 999 },
};
const notes: CreateField = { name: "notes", label: "Descrição", long: true };
const element: CreateField = {
  name: "element",
  label: "Elemento",
  initial: "conhecimento",
  choices: ELEMENTS,
};
export const IMAGE_FIELD: CreateField = {
  name: "imageAssetId",
  label: "Imagem",
  image: true,
  more: true,
};

export const imageOf = (values: CreatedValues) =>
  values.imageAssetId ? { imageAssetId: values.imageAssetId } : {};
const upgradesFor = (...targets: UpgradeTarget[]): CreateField => ({
  name: "upgrades",
  label: "Melhorias",
  upgrades: targets,
  more: true,
});

const attackStats: CreateField[] = [
  { name: "damage", label: "Dano", required: true, initial: "1d6", helpers: DICE },
  { name: "critical", label: "Crítico", initial: "20", count: { min: 2, max: 20 } },
  {
    name: "multiplier",
    label: "Multiplicador",
    initial: "2",
    helpers: MULTIPLIERS,
    helperLabel: (value) => `x${value}`,
  },
  {
    name: "damageType",
    label: "Tipo de dano",
    helpers: DAMAGE_TYPES.map(({ label }) => label),
    more: true,
  },
  { name: "range", label: "Alcance", more: true },
];

export const ATTACK_VARIANTS: CreateVariant[] = [
  {
    value: "ataque",
    label: "Ataque",
    fields: [
      name,
      ...attackStats,
      { name: "skill", label: "Perícia do teste", options: SKILL_OPTIONS, initial: "luta" },
      { name: "bonus", label: "Bônus no teste", initial: "0", count: { min: -20, max: 50 } },
      {
        name: "damageAttribute",
        label: "Atributo no dano",
        options: ATTRIBUTE_OPTIONS,
        more: true,
      },
      { name: "extraDamage", label: "Dano extra", initial: "", more: true },
      { name: "notes", label: "Anotações", long: true, more: true },
      IMAGE_FIELD,
    ],
  },
];

export function toAttack(values: CreatedValues, base: SheetAttack = newAttack()): SheetAttack {
  const attribute = values.damageAttribute;
  return {
    id: base.id,
    name: values.name ?? base.name,
    bonus: readCount(values.bonus, 0),
    damage: values.damage ?? "",
    notes: values.notes ?? "",
    critical: readCount(values.critical, 20),
    multiplier: readCount(values.multiplier, 2),
    damageType: values.damageType ?? "",
    range: values.range ?? "",
    skill: values.skill ?? "",
    ...(isAttribute(attribute) ? { damageAttribute: attribute } : {}),
    extraDamage: values.extraDamage ?? "",
    ...imageOf(values),
    ...(base.boosts ? { boosts: base.boosts } : {}),
  };
}

export const EVERY_ATTACK = "todas";

const raise = (name: string, label: string): CreateField => ({
  name,
  label,
  initial: "0",
  count: { min: -MAX_BOOST, max: MAX_BOOST },
});

export const boostVariants = (attacks: readonly SheetAttack[]): CreateVariant[] => [
  {
    value: "arma",
    label: "Arma",
    fields: [
      {
        name: "attackId",
        label: "Em qual arma",
        initial: attacks[0]?.id,
        options: [
          ...attacks.map(({ id, name: label }) => ({ value: id, label })),
          ...(attacks.length > 1 ? [{ value: EVERY_ATTACK, label: "Todas as armas" }] : []),
        ],
      },
      raise("threat", "Somar na margem de ameaça"),
      raise("multiplier", "Somar no multiplicador de crítico"),
      raise("bonus", "Somar no teste de ataque"),
      { name: "damage", label: "Somar no dano", helpers: DICE, placeholder: "1d6 ou 5" },
    ],
  },
];

export const toEffect = (values: CreatedValues): WeaponEffect => ({
  threat: readCount(values.threat, 0),
  multiplier: readCount(values.multiplier, 0),
  bonus: readCount(values.bonus, 0),
  damage: values.damage ?? "",
});

export function fromAttack(attack: SheetAttack): CreatedValues {
  return {
    name: attack.name,
    damage: attack.damage,
    critical: String(attack.critical ?? 20),
    multiplier: String(attack.multiplier ?? 2),
    damageType: attack.damageType ?? "",
    range: attack.range ?? "",
    bonus: String(attack.bonus),
    skill: attack.skill ?? "",
    damageAttribute: attack.damageAttribute ?? "",
    extraDamage: attack.extraDamage ?? "",
    notes: attack.notes,
    imageAssetId: attack.imageAssetId ?? "",
  };
}

export const RITUAL_VARIANTS: CreateVariant[] = [
  {
    value: "ritual",
    label: "Ritual",
    fields: [
      name,
      element,
      { name: "circle", label: "Círculo", initial: "1", choices: CIRCLES },
      { name: "execution", label: "Execução", initial: "Padrão", helpers: EXECUTIONS },
      { name: "range", label: "Alcance", initial: "Pessoal", helpers: RITUAL_RANGES },
      { name: "dice", label: "Dados", placeholder: "2d6" },
      { name: "description", label: "Efeito e descrição", long: true },
      { name: "symbol", label: "Símbolo", symbol: true },
      { name: "area", label: "Área", more: true },
      { name: "target", label: "Alvo", more: true },
      { name: "duration", label: "Duração", more: true },
      { name: "resistance", label: "Resistência", more: true },
      { name: "diceDiscente", label: "Dados discente", more: true },
      { name: "diceTrue", label: "Dados verdadeiro", more: true },
      IMAGE_FIELD,
    ],
  },
];

export const CATALOG_RITUAL_VARIANTS: CreateVariant[] = RITUAL_VARIANTS.map((variant) => ({
  ...variant,
  fields: variant.fields.filter((entry) => entry.name !== "element"),
}));

const RITUAL_TEXT = [
  "execution",
  "range",
  "area",
  "target",
  "duration",
  "resistance",
  "dice",
  "diceDiscente",
  "diceTrue",
  "description",
  "symbol",
  "imageAssetId",
] as const;

export function toRitual(values: CreatedValues, id?: string): RitualRef {
  const element = values.element ?? "";
  const suffix = id?.split(":").at(-1) ?? createId("ritual");
  const details = Object.fromEntries(
    RITUAL_TEXT.flatMap((key) => (values[key] ? [[key, values[key]]] : [])),
  );
  return {
    id: `${element}:${suffix}`,
    label: values.name ?? "",
    circle: readCount(values.circle, 1),
    ...details,
  };
}

export function fromRitual(ritual: RitualRef, element: string | null): CreatedValues {
  return {
    name: ritual.label,
    element: element ?? "",
    circle: String(ritual.circle ?? 1),
    ...Object.fromEntries(RITUAL_TEXT.map((key) => [key, ritual[key] ?? ""])),
  };
}

export const ITEM_KIND_LABEL: Record<ItemKind, string> = {
  geral: "Item",
  arma: "Arma",
  protecao: "Proteção",
  municao: "Munição",
  amaldicoado: "Amaldiçoado",
};

export const ITEM_VARIANTS: CreateVariant[] = [
  {
    value: "geral",
    label: "Item",
    fields: [name, category, slots, quantity, notes, upgradesFor("acessorio"), IMAGE_FIELD],
  },
  {
    value: "arma",
    label: "Arma",
    fields: [
      name,
      ...attackStats,
      { name: "proficiency", label: "Proficiência", options: WEAPON_OPTIONS.proficiency },
      { name: "purpose", label: "Uso", options: WEAPON_OPTIONS.purpose },
      { name: "grip", label: "Empunhadura", options: WEAPON_OPTIONS.grip },
      category,
      slots,
      { ...notes, more: true },
      upgradesFor("arma"),
      IMAGE_FIELD,
    ],
  },
  {
    value: "protecao",
    label: "Proteção",
    fields: [
      name,
      { name: "defense", label: "Defesa", initial: "5", count: { min: 0, max: 20 } },
      category,
      slots,
      notes,
      upgradesFor("protecao"),
      IMAGE_FIELD,
    ],
  },
  {
    value: "municao",
    label: "Munição",
    fields: [
      name,
      category,
      slots,
      { ...quantity, count: { min: 0, max: 999 } },
      notes,
      upgradesFor("municao"),
      IMAGE_FIELD,
    ],
  },
  {
    value: "amaldicoado",
    label: "Amaldiçoado",
    fields: [
      name,
      element,
      { ...category, initial: "2" },
      slots,
      notes,
      upgradesFor("arma", "protecao", "acessorio"),
      IMAGE_FIELD,
    ],
  },
];

const isKind = (value: string | undefined): value is ItemKind =>
  value !== undefined && value in ITEM_KIND_LABEL;

export function toItem(values: CreatedValues, base?: InventoryItem): InventoryItem {
  const kind = isKind(values[VARIANT_KEY]) ? values[VARIANT_KEY] : "geral";
  return {
    uid: base?.uid ?? createId("item"),
    source: base?.source ?? { kind: "free" },
    name: values.name ?? "",
    slots: Math.max(MIN_ITEM_SLOTS, readCount(values.slots, 1)),
    quantity: Math.max(leastQuantity(kind), readCount(values.quantity, base?.quantity ?? 1)),
    category: values.category ?? "0",
    notes: values.notes ?? "",
    equipped: base?.equipped ?? kind === "protecao",
    kind,
    defense: Math.max(0, readCount(values.defense, 0)),
    element: values.element ?? "",
    upgrades: readUpgrades(values.upgrades),
    ...imageOf(values),
  };
}

export function fromItem(item: InventoryItem): CreatedValues {
  return {
    [VARIANT_KEY]: item.kind ?? "geral",
    name: item.name,
    category: item.category || "0",
    slots: String(item.slots),
    quantity: String(item.quantity),
    notes: item.notes,
    defense: String(item.defense ?? 0),
    element: item.element ?? "",
    upgrades: JSON.stringify(item.upgrades ?? []),
    imageAssetId: item.imageAssetId ?? "",
  };
}

export function weaponAttack(values: CreatedValues): SheetAttack {
  const melee = values.purpose === "corpo-a-corpo";
  return toAttack({
    ...values,
    skill: melee ? "luta" : "pontaria",
    damageAttribute: melee ? "for" : "",
    notes: readUpgrades(values.upgrades)
      .map((upgrade) => upgrade.name)
      .join(", "),
  });
}
