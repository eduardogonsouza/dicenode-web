import type { ReactNode } from "react";
import { Choice } from "@/components/PaperControls";
import { Stepper } from "@/components/Stepper";
import { readWords, writeList } from "./homebrewLists";
import styles from "../../pages.module.scss";

export type SetValue = (key: string, value: string) => void;

interface FieldProps {
  label: string;
  children: ReactNode;
}

export function Field({ label, children }: FieldProps) {
  return (
    <div className={styles.homebrewField}>
      <span className={styles.homebrewFieldLabel}>{label}</span>
      {children}
    </div>
  );
}

interface PickProps {
  label: string;
  field: string;
  values: Record<string, string>;
  options: readonly { value: string; label: ReactNode }[];
  onSet: SetValue;
}

export function Pick({ label, field, values, options, onSet }: PickProps) {
  return (
    <Field label={label}>
      <Choice
        label={label}
        value={values[field] ?? ""}
        options={options}
        onChange={(value) => onSet(field, value)}
      />
    </Field>
  );
}

interface CountProps {
  label: string;
  field: string;
  values: Record<string, string>;
  min: number;
  max: number;
  onSet: SetValue;
  format?: (value: number) => string;
}

export function Count({ label, field, values, min, max, onSet, format = String }: CountProps) {
  const value = Number.parseInt(values[field] ?? "", 10) || min;
  return (
    <Field label={label}>
      <Stepper
        label={label.toLowerCase()}
        canLower={value > min}
        canRaise={value < max}
        onLower={() => onSet(field, String(value - 1))}
        onRaise={() => onSet(field, String(value + 1))}
      >
        <output className={styles.homebrewCount}>{format(value)}</output>
      </Stepper>
    </Field>
  );
}

interface DropProps {
  label: string;
  field: string;
  values: Record<string, string>;
  options: readonly { value: string; label: string }[];
  onSet: SetValue;
}

export function Drop({ label, field, values, options, onSet }: DropProps) {
  const value = values[field] ?? "";
  const known = options.some((option) => option.value === value);
  return (
    <Field label={label}>
      <select
        aria-label={label}
        className={styles.homebrewSelect}
        value={value}
        onChange={(event) => onSet(field, event.target.value)}
      >
        {!known && value && <option value={value}>{value}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

interface TypedProps {
  label: string;
  field: string;
  values: Record<string, string>;
  helpers: readonly string[];
  onSet: SetValue;
  helperLabel?: (helper: string) => string;
  placeholder?: string;
}

export function Typed({
  label,
  field,
  values,
  helpers,
  onSet,
  helperLabel = (helper) => helper,
  placeholder,
}: TypedProps) {
  return (
    <Field label={label}>
      <input
        aria-label={label}
        className={styles.homebrewInput}
        value={values[field] ?? ""}
        placeholder={placeholder}
        onChange={(event) => onSet(field, event.target.value)}
      />
      <div className={styles.homebrewHelpers}>
        {helpers.map((helper) => (
          <button
            key={helper}
            type="button"
            className={styles.homebrewHelper}
            aria-label={`Usar ${helperLabel(helper)}`}
            aria-pressed={values[field] === helper}
            onClick={() => onSet(field, helper)}
          >
            {helperLabel(helper)}
          </button>
        ))}
      </div>
    </Field>
  );
}

interface WriteProps {
  label: string;
  field: string;
  values: Record<string, string>;
  onSet: SetValue;
  long?: boolean;
  placeholder?: string;
}

export function Write({ label, field, values, onSet, long = false, placeholder }: WriteProps) {
  const shared = {
    "aria-label": label,
    className: styles.homebrewInput,
    value: values[field] ?? "",
    placeholder,
  };
  return (
    <Field label={label}>
      {long ? (
        <textarea {...shared} rows={4} onChange={(event) => onSet(field, event.target.value)} />
      ) : (
        <input {...shared} onChange={(event) => onSet(field, event.target.value)} />
      )}
    </Field>
  );
}

interface PickManyProps {
  label: string;
  field: string;
  values: Record<string, string>;
  options: readonly { value: string; label: string; detail?: string }[];
  onSet: SetValue;
}

export function PickMany({ label, field, values, options, onSet }: PickManyProps) {
  const chosen = readWords(values[field]);
  const toggle = (value: string) =>
    onSet(
      field,
      writeList(
        chosen.includes(value) ? chosen.filter((entry) => entry !== value) : [...chosen, value],
      ),
    );
  return (
    <div className={styles.homebrewField}>
      <div className={styles.homebrewPickHead}>
        <span className={styles.homebrewFieldLabel}>{label}</span>
        <span className={styles.homebrewPickCount}>
          {chosen.length === 1 ? "1 escolhida" : `${chosen.length} escolhidas`} · toque para marcar
        </span>
      </div>
      <div className={styles.homebrewPickCards} role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={styles.homebrewPickCard}
            aria-pressed={chosen.includes(option.value)}
            onClick={() => toggle(option.value)}
          >
            <b>{option.label}</b>
            {option.detail && <small>{option.detail}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
