import { VARIANT_KEY, type CreatedValues } from "@/features/characters/createdValues";
import { readCritical } from "@/features/characters/sheet";
import type { HomebrewDraft, HomebrewKind } from "@/types/homebrew";
import type { CatalogEntry } from "@/types/ordem";
import { isRuleVariant, ruleDraft, ruleValues } from "./homebrewCharacter";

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

const count = (value: string | undefined, fallback = 0) => {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const image = (values: CreatedValues) =>
  values.imageAssetId ? { imageAssetId: values.imageAssetId } : {};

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

export function homebrewKindOf(catalogKind: string): HomebrewKind | null {
  return HOMEBREW_KINDS.find((kind) => kind === catalogKind) ?? null;
}

const isItemKind = (value: string): value is (typeof ITEM_KINDS)[number] =>
  (ITEM_KINDS as readonly string[]).includes(value);

export function homebrewData(values: CreatedValues): HomebrewDraft {
  const variant = values[VARIANT_KEY] ?? "geral";
  const name = (values.name ?? "").trim();
  if (isRuleVariant(variant)) {
    return ruleDraft(variant, values);
  }
  if (variant === "weapon") {
    return {
      kind: "weapon",
      name,
      data: {
        ...copy(values, WEAPON_TEXT),
        critical: `${count(values.critical, 20)}/x${count(values.multiplier, 2)}`,
        category: count(values.category),
        slots: count(values.slots, 1),
        note: values.notes ?? "",
        ...image(values),
      },
    };
  }
  if (variant === "power") {
    return {
      kind: "power",
      name,
      data: {
        classId: values.classId || "todas",
        kind: "poder",
        description: values.description ?? "",
        ...image(values),
      },
    };
  }
  if (variant === "ritual") {
    return {
      kind: "ritual",
      name,
      data: {
        ...copy(values, RITUAL_TEXT),
        circle: count(values.circle, 1),
        upgrades: [],
        ...image(values),
      },
    };
  }
  return {
    kind: "item",
    name,
    data: {
      itemKind: isItemKind(variant) ? variant : "geral",
      category: count(values.category),
      slots: count(values.slots, 1),
      defense: count(values.defense),
      element: values.element ?? "",
      description: values.notes ?? "",
      ...image(values),
    },
  };
}

function text(data: unknown, key: string) {
  const value = (data as Record<string, unknown> | null)?.[key];
  return typeof value === "number" ? String(value) : typeof value === "string" ? value : "";
}

export function homebrewValues(entry: CatalogEntry): CreatedValues {
  const read = (key: string) => text(entry.data, key);
  const shared = { name: entry.name, imageAssetId: read("imageAssetId") };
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
    };
  }
  if (entry.kind === "ritual") {
    return {
      ...shared,
      [VARIANT_KEY]: "ritual",
      ...Object.fromEntries(RITUAL_TEXT.map((key) => [key, read(key)])),
      circle: read("circle") || "1",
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
