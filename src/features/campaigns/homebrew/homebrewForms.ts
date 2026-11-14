import type { CreateField, CreateVariant } from "@/features/characters/CreateDialog";
import { IMAGE_FIELD, ITEM_VARIANTS, RITUAL_VARIANTS } from "@/features/characters/sheetForms";
import type { HomebrewKind } from "@/types/homebrew";

const RITUAL_FIELDS = new Set([
  "name",
  "element",
  "circle",
  "execution",
  "range",
  "target",
  "duration",
  "resistance",
  "description",
  "imageAssetId",
]);

const forCatalog = (fields: readonly CreateField[]) =>
  fields.filter((entry) => !entry.upgrades && entry.name !== "quantity");

const ITEM_FORMS: CreateVariant[] = ITEM_VARIANTS.map((variant) => ({
  ...variant,
  value: variant.value === "arma" ? "weapon" : variant.value,
  fields: forCatalog(variant.fields),
}));

const POWER_FORM: CreateVariant = {
  value: "power",
  label: "Poder",
  fields: [
    { name: "name", label: "Nome", required: true },
    { name: "description", label: "Descrição", long: true },
    IMAGE_FIELD,
  ],
};

const RITUAL_FORM: CreateVariant = {
  value: "ritual",
  label: "Ritual",
  fields: RITUAL_VARIANTS.flatMap((variant) => variant.fields).filter((entry) =>
    RITUAL_FIELDS.has(entry.name),
  ),
};

export const HOMEBREW_VARIANTS: CreateVariant[] = [...ITEM_FORMS, POWER_FORM, RITUAL_FORM];

export function variantsForKind(kind: HomebrewKind): CreateVariant[] {
  if (kind === "weapon") return ITEM_FORMS.filter((variant) => variant.value === "weapon");
  if (kind === "item") return ITEM_FORMS.filter((variant) => variant.value !== "weapon");
  return [kind === "power" ? POWER_FORM : RITUAL_FORM];
}
