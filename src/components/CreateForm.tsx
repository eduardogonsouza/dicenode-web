import { useState } from "react";
import {
  Count,
  Drop,
  Pick,
  Typed,
  Write,
  type FormValues,
  type SetValue,
} from "@/components/FormControls";
import { InlineEditor } from "@/components/Card";
import { VARIANT_KEY } from "@/utils/campaigns/homebrew/homebrewDefaults";
import type { CreatedValues, ItemUpgrade } from "@/types/character";
import type { OrdemCatalog, UpgradeTarget } from "@/types/ordem";
import { ImageField } from "./ImageField";
import { SymbolPicker } from "./SymbolPicker";
import { UpgradeList } from "./UpgradeList";

interface FieldOption {
  value: string;
  label: string;
  element?: string;
}

export interface CreateField {
  name: string;
  label: string;
  initial?: string;
  required?: boolean;
  more?: boolean;
  long?: boolean | "plain";
  placeholder?: string;
  count?: { min: number; max: number };
  helpers?: readonly string[];
  helperLabel?: (helper: string) => string;
  choices?: readonly FieldOption[];
  options?: readonly FieldOption[];
  upgrades?: readonly UpgradeTarget[];
  image?: boolean;
  symbol?: boolean;
}

export interface CreateVariant {
  value: string;
  label: string;
  fields: readonly CreateField[];
}

interface CreateFormProps {
  title: string;
  variants: readonly CreateVariant[];
  values?: CreatedValues;
  catalog?: OrdemCatalog;
  saveLabel?: string;
  onSave: (values: CreatedValues) => unknown;
  onClose: () => void;
}

export function readCount(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function readUpgrades(value: string | undefined): ItemUpgrade[] {
  return upgradeDrafts(value).filter((entry) => entry.name.trim() !== "");
}

function upgradeDrafts(value: string | undefined): ItemUpgrade[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is ItemUpgrade => typeof entry?.name === "string")
      : [];
  } catch {
    return [];
  }
}

const fieldsOf = (variants: readonly CreateVariant[], variant: string) =>
  variants.find((entry) => entry.value === variant)?.fields ?? [];

const initialsOf = (fields: readonly CreateField[], given: FormValues) =>
  Object.fromEntries(
    fields.flatMap((entry) =>
      given[entry.name] === undefined && entry.initial !== undefined
        ? [[entry.name, entry.initial]]
        : [],
    ),
  );

const isWide = (entry: CreateField) =>
  Boolean(
    entry.long || entry.upgrades || entry.image || entry.symbol || entry.choices || entry.helpers,
  );

function FieldControl({
  entry,
  values,
  catalog,
  onSet,
}: {
  entry: CreateField;
  values: FormValues;
  catalog: OrdemCatalog | undefined;
  onSet: SetValue;
}) {
  const bound = { label: entry.label, field: entry.name, values, onSet };
  if (entry.image) {
    return (
      <ImageField
        label={entry.label}
        assetId={values[entry.name] ?? ""}
        onChange={(assetId) => onSet(entry.name, assetId)}
      />
    );
  }
  if (entry.symbol) {
    return (
      <SymbolPicker
        name={values.name ?? ""}
        element={values.element ?? null}
        symbol={values[entry.name] ?? ""}
        image={values.imageAssetId}
        rituals={catalog?.rituals ?? []}
        onPick={(symbol) => onSet(entry.name, symbol)}
      />
    );
  }
  if (entry.upgrades) {
    return (
      <UpgradeList
        upgrades={upgradeDrafts(values[entry.name])}
        onChange={(upgrades) => onSet(entry.name, JSON.stringify(upgrades))}
        targets={entry.upgrades}
        catalog={catalog}
      />
    );
  }
  if (entry.choices) {
    return <Pick {...bound} options={entry.choices} />;
  }
  if (entry.options) {
    return <Drop {...bound} options={entry.options} />;
  }
  if (entry.count) {
    return <Count {...bound} min={entry.count.min} max={entry.count.max} />;
  }
  if (entry.helpers) {
    return (
      <Typed
        {...bound}
        helpers={entry.helpers}
        helperLabel={entry.helperLabel}
        placeholder={entry.placeholder}
      />
    );
  }
  return (
    <Write {...bound} long={entry.long} required={entry.required} placeholder={entry.placeholder} />
  );
}

function FieldGrid(props: {
  fields: readonly CreateField[];
  values: FormValues;
  catalog: OrdemCatalog | undefined;
  onSet: SetValue;
}) {
  const { fields, ...rest } = props;
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-[18px]">
      {fields.map((entry) => (
        <div
          key={entry.name}
          className="data-wide:col-span-full"
          data-wide={isWide(entry) || undefined}
        >
          <FieldControl entry={entry} {...rest} />
        </div>
      ))}
    </div>
  );
}

export function CreateForm({
  title,
  variants,
  values,
  catalog,
  saveLabel,
  onSave,
  onClose,
}: CreateFormProps) {
  const [current, setCurrent] = useState<FormValues>(() => {
    const variant = values?.[VARIANT_KEY] ?? variants[0]?.value ?? "";
    const given = { ...values, [VARIANT_KEY]: variant };
    return { ...initialsOf(fieldsOf(variants, variant), given), ...given };
  });
  const variant = current[VARIANT_KEY] ?? "";
  const fields = fieldsOf(variants, variant);
  const essentials = fields.filter((entry) => !entry.more);
  const more = fields.filter((entry) => entry.more);
  const set: SetValue = (key, value) => setCurrent((now) => ({ ...now, [key]: value }));
  const choose = (next: string) =>
    setCurrent((now) => ({
      ...now,
      ...initialsOf(fieldsOf(variants, next), now),
      [VARIANT_KEY]: next,
    }));

  const save = () => {
    const read = Object.fromEntries(
      fields.map((entry) => [entry.name, (current[entry.name] ?? "").trim()]),
    );
    if (fields.some((entry) => entry.required && !read[entry.name])) {
      return;
    }
    if (onSave({ ...read, [VARIANT_KEY]: variant }) !== false) {
      onClose();
    }
  };

  const grid = { values: current, catalog, onSet: set };
  return (
    <InlineEditor title={title} onCancel={onClose} onSave={save} saveLabel={saveLabel}>
      {variants.length > 1 && (
        <Pick
          label="Tipo"
          field={VARIANT_KEY}
          values={current}
          options={variants}
          onSet={(_, next) => choose(next)}
        />
      )}
      <FieldGrid fields={essentials} {...grid} />
      {more.length > 0 && (
        <details className="border-t border-line">
          <summary className="py-3 cursor-pointer [font:600_var(--text-xs)/1.2_var(--font-sans)]">
            Mais detalhes
          </summary>
          <div className="grid gap-[18px] pb-2">
            <FieldGrid fields={more} {...grid} />
          </div>
        </details>
      )}
    </InlineEditor>
  );
}
