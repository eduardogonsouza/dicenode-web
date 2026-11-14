import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { Dialog, DialogActions } from "@/components/Dialog";
import { Choice } from "@/components/PaperControls";
import { TextField } from "@/components/TextField";
import field from "@/components/components.module.scss";
import type { ItemUpgrade } from "@/types/character";
import type { OrdemCatalog, UpgradeTarget } from "@/types/ordem";
import { VARIANT_KEY, type CreatedValues } from "./createdValues";
import { ImageField } from "./ImageField";
import { UpgradeList } from "./UpgradeList";
import styles from "./characters.module.scss";

export interface CreateField {
  name: string;
  label: string;
  size?: "short" | "half" | "full";
  long?: boolean;
  required?: boolean;
  initial?: string;
  options?: ReadonlyArray<{ value: string; label: string }>;
  upgrades?: readonly UpgradeTarget[];
  image?: boolean;
}

export interface CreateVariant {
  value: string;
  label: string;
  fields: readonly CreateField[];
}

export type { CreatedValues } from "./createdValues";

interface CreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  variants: readonly CreateVariant[];
  values?: CreatedValues;
  submitLabel?: string;
  catalog?: OrdemCatalog;
  onCreate: (values: CreatedValues) => void;
}

const LONG_ROWS = 4;
export { VARIANT_KEY } from "./createdValues";

export function readCount(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function readUpgrades(value: string | undefined): ItemUpgrade[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is ItemUpgrade =>
            typeof entry?.name === "string" && entry.name.trim() !== "",
        )
      : [];
  } catch {
    return [];
  }
}

function FieldInput({
  entry,
  value,
  catalog,
}: {
  entry: CreateField;
  value: string | undefined;
  catalog: OrdemCatalog | undefined;
}) {
  const initial = value ?? entry.initial;
  if (entry.image) {
    return <ImageField name={entry.name} label={entry.label} initial={initial} />;
  }
  if (entry.upgrades) {
    return (
      <UpgradeList
        name={entry.name}
        initial={readUpgrades(initial)}
        targets={entry.upgrades}
        catalog={catalog}
      />
    );
  }
  if (entry.options) {
    return (
      <label className={styles.traitsCreateChoice}>
        <span>{entry.label}</span>
        <select name={entry.name} defaultValue={initial} className={field.fieldPaperField}>
          {entry.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <TextField
      name={entry.name}
      label={entry.label}
      required={entry.required}
      defaultValue={initial}
      rows={entry.long ? LONG_ROWS : undefined}
    />
  );
}

function sizeOf(entry: CreateField) {
  return entry.long || entry.upgrades || entry.image ? "full" : (entry.size ?? "half");
}

export function CreateDialog({
  open,
  onOpenChange,
  title,
  variants,
  values,
  submitLabel = "Criar",
  catalog,
  onCreate,
}: CreateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} wide>
      <CreateForm
        variants={variants}
        values={values}
        catalog={catalog}
        submitLabel={submitLabel}
        onCancel={() => onOpenChange(false)}
        onCreate={(created) => {
          onCreate(created);
          onOpenChange(false);
        }}
      />
    </Dialog>
  );
}

function CreateForm({
  variants,
  values,
  catalog,
  submitLabel,
  onCancel,
  onCreate,
}: {
  variants: readonly CreateVariant[];
  values: CreatedValues | undefined;
  catalog: OrdemCatalog | undefined;
  submitLabel: string;
  onCancel: () => void;
  onCreate: (values: CreatedValues) => void;
}) {
  const [variant, setVariant] = useState(values?.[VARIANT_KEY] ?? variants[0]?.value ?? "");
  const fields = variants.find((entry) => entry.value === variant)?.fields ?? [];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const read = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([key, value]) => [key, String(value).trim()]),
    );
    if (fields.some((entry) => entry.required && !read[entry.name])) {
      return;
    }
    onCreate({ ...read, [VARIANT_KEY]: variant });
  };

  return (
    <form className={styles.traitsCreateForm} onSubmit={submit}>
      {variants.length > 1 && (
        <div className={styles.traitsCreateKinds}>
          <Choice
            label="Tipo"
            value={variant}
            options={variants.map(({ value, label }) => ({ value, label }))}
            onChange={setVariant}
          />
        </div>
      )}
      <div key={variant} className={styles.traitsCreateGrid}>
        {fields.map((entry) => (
          <div key={entry.name} data-size={sizeOf(entry)}>
            <FieldInput entry={entry} value={values?.[entry.name]} catalog={catalog} />
          </div>
        ))}
      </div>
      <DialogActions>
        <Button tone="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button tone="ink" type="submit">
          {submitLabel}
        </Button>
      </DialogActions>
    </form>
  );
}
