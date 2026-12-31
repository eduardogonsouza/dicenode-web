import type { CreatedValues } from "@/types/character";
import { newEntryName, VARIANT_KEY } from "./homebrewDefaults";
import { readCritical } from "@/utils/characters/sheet";
import type { CatalogEntry, HomebrewDraft, HomebrewKind } from "@/types/ordem";
import { isRuleVariant, ruleData, ruleValues } from "./homebrewCharacter";
import { readObject } from "./homebrewLists";

const ITEM_KINDS = ["geral", "protecao", "municao", "amaldicoado"] as const;
const WEAPON_TEXT = ["proficiency", "grip", "purpose", "damage", "range", "damageType"] as const;
const RITUAL_TEXT = [
  "element",
  "execution",
  "range",
  "target",
  "duration",
  "resistance",
  "description",
] as const;
const OPTIONAL_KEYS = ["step", "imageAssetId", "cost", "symbol"];

const count = (value: string | undefined, fallback = 0) => {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const copy = (values: CreatedValues, keys: readonly string[]) =>
  Object.fromEntries(keys.map((key) => [key, values[key] ?? ""]));

const HOMEBREW_KINDS: readonly HomebrewKind[] = [
  "weapon",
  "item",
  "power",
  "ritual",
  "condition",
  "upgrade",
  "origin",
  "class",
  "trail",
];

function homebrewKindOf(catalogKind: string): HomebrewKind | null {
  return HOMEBREW_KINDS.find((kind) => kind === catalogKind) ?? null;
}

const isItemKind = (value: string): value is (typeof ITEM_KINDS)[number] =>
  (ITEM_KINDS as readonly string[]).includes(value);

function kindData(values: CreatedValues): {
  kind: HomebrewKind;
  data: Record<string, unknown>;
} {
  const variant = values[VARIANT_KEY] ?? "geral";
  if (isRuleVariant(variant)) {
    return { kind: variant, data: ruleData(variant, values) };
  }
  if (variant === "weapon") {
    return {
      kind: "weapon",
      data: {
        ...copy(values, WEAPON_TEXT),
        critical: `${count(values.critical, 20)}/x${count(values.multiplier, 2)}`,
        category: count(values.category),
        slots: count(values.slots, 1),
        note: values.notes ?? "",
      },
    };
  }
  if (variant === "power") {
    return {
      kind: "power",
      data: {
        classId: values.classId || "todas",
        kind: "poder",
        description: values.description ?? "",
        ...(values.cost ? { cost: values.cost } : {}),
      },
    };
  }
  if (variant === "ritual") {
    return {
      kind: "ritual",
      data: {
        ...copy(values, RITUAL_TEXT),
        circle: count(values.circle, 1),
        upgrades: readObject(values.base).upgrades ?? [],
        ...(values.symbol ? { symbol: values.symbol } : {}),
      },
    };
  }
  return {
    kind: "item",
    data: {
      itemKind: isItemKind(variant) ? variant : "geral",
      category: count(values.category),
      slots: count(values.slots, 1),
      defense: count(values.defense),
      element: values.element ?? "",
      description: values.notes ?? "",
    },
  };
}

const without = (data: Record<string, unknown>, keys: readonly string[]) =>
  Object.fromEntries(Object.entries(data).filter(([key]) => !keys.includes(key)));

export const packedDraft = (
  kind: string,
  newName: string,
  values: CreatedValues,
  data: Record<string, unknown>,
): HomebrewDraft => ({
  kind,
  name: values.name?.trim() || newName,
  draft: Boolean(values.step),
  data: {
    ...without(readObject(values.base), OPTIONAL_KEYS),
    ...without(data, ["step"]),
    ...(values.imageAssetId ? { imageAssetId: values.imageAssetId } : {}),
    ...(values.step ? { step: count(values.step) } : {}),
  },
});

export function homebrewData(values: CreatedValues): HomebrewDraft {
  const { kind, data } = kindData(values);
  return packedDraft(kind, newEntryName(kind), values, data);
}

function text(data: unknown, key: string) {
  const value = (data as Record<string, unknown> | null)?.[key];
  return typeof value === "number" ? String(value) : typeof value === "string" ? value : "";
}

export const isDraft = ({ draft = false, data }: CatalogEntry) =>
  draft || typeof data.step === "number";

export const packedValues = (entry: CatalogEntry, newName: string): CreatedValues => ({
  base: JSON.stringify(entry.data),
  step: isDraft(entry) ? text(entry.data, "step") || "0" : "",
  name: entry.name === newName ? "" : entry.name,
  imageAssetId: text(entry.data, "imageAssetId"),
});

export function homebrewValues(entry: CatalogEntry): CreatedValues {
  const read = (key: string) => text(entry.data, key);
  const homebrewKind = homebrewKindOf(entry.kind);
  const shared = packedValues(entry, homebrewKind ? newEntryName(homebrewKind) : "");
  if (isRuleVariant(entry.kind)) {
    return { ...shared, [VARIANT_KEY]: entry.kind, ...ruleValues(entry.kind, entry.data) };
  }
  if (entry.kind === "weapon") {
    const { critical, multiplier } = readCritical(read("critical"));
    return {
      ...shared,
      [VARIANT_KEY]: "weapon",
      ...Object.fromEntries(WEAPON_TEXT.map((key) => [key, read(key)])),
      critical: String(critical),
      multiplier: String(multiplier),
      category: read("category") || "0",
      slots: read("slots"),
      notes: read("note"),
    };
  }
  if (entry.kind === "power") {
    return {
      ...shared,
      [VARIANT_KEY]: "power",
      description: read("description"),
      classId: read("classId") || "todas",
      cost: read("cost"),
    };
  }
  if (entry.kind === "ritual") {
    return {
      ...shared,
      [VARIANT_KEY]: "ritual",
      ...Object.fromEntries(RITUAL_TEXT.map((key) => [key, read(key)])),
      circle: read("circle") || "1",
      symbol: read("symbol"),
    };
  }
  return {
    ...shared,
    [VARIANT_KEY]: read("itemKind") || "geral",
    category: read("category") || "0",
    slots: read("slots"),
    defense: read("defense"),
    element: read("element"),
    notes: read("description"),
  };
}
