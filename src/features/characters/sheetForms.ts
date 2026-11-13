import { newAttack } from "@/features/bestiary/attacks";
import { WEAPON_OPTIONS } from "@/features/catalog/details";
import { attributes, elements, skills } from "@/features/ordem/skills";
import { createId } from "@/lib/id";
import type { InventoryItem, ItemKind, RitualRef, SheetAttack } from "@/types/character";
import type { AttributeKey, UpgradeTarget } from "@/types/ordem";
import {
  readCount,
  readUpgrades,
  VARIANT_KEY,
  type CreatedValues,
  type CreateField,
  type CreateVariant,
} from "./CreateDialog";
import { ATTACK_SKILLS, ITEM_CATEGORIES } from "./sheet";

const ELEMENT_OPTIONS = elements.map((entry) => ({ value: entry.value, label: entry.label }));

const CATEGORY_OPTIONS = [
  { value: "0", label: "0" },
  ...ITEM_CATEGORIES.map((label, index) => ({ value: String(index + 1), label })),
];

const CIRCLE_OPTIONS = [1, 2, 3, 4].map((circle) => ({
  value: String(circle),
  label: `${circle}º círculo`,
}));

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
  size: "short",
  initial: "0",
  options: CATEGORY_OPTIONS,
};
const slots: CreateField = { name: "slots", label: "Espaços", size: "short", initial: "1" };
const quantity: CreateField = {
  name: "quantity",
  label: "Quantidade",
  size: "short",
  initial: "1",
};
const notes: CreateField = { name: "notes", label: "Descrição", long: true };
export const IMAGE_FIELD: CreateField = { name: "imageAssetId", label: "Imagem", image: true };

export const imageOf = (values: CreatedValues) =>
  values.imageAssetId ? { imageAssetId: values.imageAssetId } : {};
const upgradesFor = (...targets: UpgradeTarget[]): CreateField => ({
  name: "upgrades",
  label: "Melhorias",
  upgrades: targets,
});

const attackStats: CreateField[] = [
  { name: "damage", label: "Dano", size: "short", required: true, initial: "1d6" },
  { name: "critical", label: "Crítico", size: "short", initial: "20" },
  { name: "multiplier", label: "Multiplicador", size: "short", initial: "2" },
  { name: "damageType", label: "Tipo de dano", size: "short" },
  { name: "range", label: "Alcance", size: "short" },
];

export const ATTACK_VARIANTS: CreateVariant[] = [
  {
    value: "ataque",
    label: "Ataque",
    fields: [
      name,
      ...attackStats,
      { name: "bonus", label: "Bônus no teste", size: "short", initial: "0" },
      { name: "skill", label: "Perícia do teste", options: SKILL_OPTIONS, initial: "luta" },
      { name: "damageAttribute", label: "Atributo no dano", options: ATTRIBUTE_OPTIONS },
      { name: "extraDamage", label: "Dano extra", initial: "" },
      { name: "notes", label: "Anotações", long: true },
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
  };
}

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
      { name: "element", label: "Elemento", options: ELEMENT_OPTIONS, initial: "conhecimento" },
      { name: "circle", label: "Círculo", options: CIRCLE_OPTIONS, initial: "1" },
      { name: "execution", label: "Execução", size: "short", initial: "Padrão" },
      { name: "range", label: "Alcance", size: "short", initial: "Pessoal" },
      { name: "area", label: "Área", size: "short" },
      { name: "target", label: "Alvo", size: "short" },
      { name: "duration", label: "Duração", size: "short" },
      { name: "resistance", label: "Resistência", size: "short" },
      { name: "dice", label: "Dados", size: "short" },
      { name: "diceDiscente", label: "Dados discente", size: "short" },
      { name: "diceTrue", label: "Dados verdadeiro", size: "short" },
      { name: "description", label: "Efeito e descrição", long: true },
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
    fields: [name, category, slots, quantity, upgradesFor("acessorio"), notes, IMAGE_FIELD],
  },
  {
    value: "arma",
    label: "Arma",
    fields: [
      name,
      { name: "proficiency", label: "Proficiência", options: WEAPON_OPTIONS.proficiency },
      { name: "purpose", label: "Tipo", options: WEAPON_OPTIONS.purpose },
      { name: "grip", label: "Empunhadura", options: WEAPON_OPTIONS.grip },
      ...attackStats,
      category,
      slots,
      upgradesFor("arma"),
      notes,
      IMAGE_FIELD,
    ],
  },
  {
    value: "protecao",
    label: "Proteção",
    fields: [
      name,
      { name: "defense", label: "Defesa", size: "short", required: true, initial: "5" },
      category,
      slots,
      upgradesFor("protecao"),
      notes,
      IMAGE_FIELD,
    ],
  },
  {
    value: "municao",
    label: "Munição",
    fields: [name, category, slots, quantity, upgradesFor("municao"), notes, IMAGE_FIELD],
  },
  {
    value: "amaldicoado",
    label: "Amaldiçoado",
    fields: [
      name,
      { name: "element", label: "Elemento", options: ELEMENT_OPTIONS, initial: "conhecimento" },
      { ...category, initial: "2" },
      slots,
      upgradesFor("arma", "protecao", "acessorio"),
      notes,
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
    slots: Math.max(0, readCount(values.slots, 1)),
    quantity: Math.max(1, readCount(values.quantity, base?.quantity ?? 1)),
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
