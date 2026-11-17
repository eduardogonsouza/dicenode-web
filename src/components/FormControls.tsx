import type { CSSProperties, ReactNode, SelectHTMLAttributes } from "react";
import { NumberField } from "./NumberField";
import { Choice } from "./PaperControls";
import styles from "@/styles/components.module.scss";
import { RichField } from "@/components/richDoc/RichField";

export type FormValues = Record<string, string>;
export type SetValue = (key: string, value: string) => void;

interface BoundProps {
  label: string;
  field: string;
  values: FormValues;
  onSet: SetValue;
}

function Dot({ color }: { color: string }) {
  return (
    <span
      className={styles.formControlsDot}
      style={{ "--dot": color } as CSSProperties}
      aria-hidden="true"
    />
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.formControlsField}>
      <span className={styles.formControlsLabel}>{label}</span>
      {children}
    </div>
  );
}

interface PickProps extends BoundProps {
  options: readonly { value: string; label: string; color?: string }[];
}

export function Pick({ label, field, values, options, onSet }: PickProps) {
  return (
    <Field label={label}>
      <Choice
        label={label}
        value={values[field] ?? ""}
        options={options.map((option) => ({
          value: option.value,
          label: option.color ? (
            <span className={styles.formControlsColored}>
              <Dot color={option.color} />
              {option.label}
            </span>
          ) : (
            option.label
          ),
        }))}
        onChange={(value) => onSet(field, value)}
      />
    </Field>
  );
}

interface CountProps extends BoundProps {
  min: number;
  max: number;
}

export function Count({ label, field, values, min, max, onSet }: CountProps) {
  const parsed = Number.parseInt(values[field] ?? "", 10);
  return (
    <Field label={label}>
      <NumberField
        aria-label={label}
        live
        stepLabel={label.toLowerCase()}
        value={Number.isFinite(parsed) ? parsed : min}
        min={min}
        max={max}
        onCommit={(value) => onSet(field, String(value))}
      />
    </Field>
  );
}

interface DropProps extends BoundProps {
  options: readonly { value: string; label: string }[];
}

export function Drop({ label, field, values, options, onSet }: DropProps) {
  return (
    <Field label={label}>
      <Select
        aria-label={label}
        value={values[field] ?? ""}
        options={options}
        onChange={(event) => onSet(field, event.target.value)}
      />
    </Field>
  );
}

interface TypedProps extends BoundProps {
  helpers: readonly string[];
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
        className={styles.formControlsInput}
        value={values[field] ?? ""}
        placeholder={placeholder}
        onChange={(event) => onSet(field, event.target.value)}
      />
      <div className={styles.formControlsHelpers}>
        {helpers.map((helper) => (
          <button
            key={helper}
            type="button"
            className={styles.formControlsHelper}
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

interface WriteProps extends BoundProps {
  long?: boolean | "plain";
  required?: boolean;
  placeholder?: string;
}

export function Write({
  label,
  field,
  values,
  onSet,
  long = false,
  required,
  placeholder,
}: WriteProps) {
  const shared = {
    "aria-label": label,
    className: styles.formControlsInput,
    value: values[field] ?? "",
    required,
    placeholder,
  };
  return (
    <Field label={label}>
      {long === "plain" ? (
        <textarea {...shared} rows={4} onChange={(event) => onSet(field, event.target.value)} />
      ) : long ? (
        <RichField
          label={label}
          value={values[field] ?? ""}
          placeholder={placeholder}
          onChange={(value) => onSet(field, value)}
        />
      ) : (
        <input {...shared} onChange={(event) => onSet(field, event.target.value)} />
      )}
    </Field>
  );
}

interface PickOption {
  value: string;
  label: string;
  detail?: ReactNode;
  color?: string;
  muted?: boolean;
  disabled?: boolean;
}

interface PickManyProps {
  label: string;
  options: readonly PickOption[];
  chosen: readonly string[];
  onToggle: (value: string) => void;
}

export function PickMany({ label, options, chosen, onToggle }: PickManyProps) {
  return (
    <div className={styles.formControlsPicks} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.formControlsPick}
          aria-pressed={chosen.includes(option.value)}
          disabled={option.disabled}
          data-muted={option.muted || undefined}
          onClick={() => onToggle(option.value)}
        >
          <b>
            {option.color && <Dot color={option.color} />}
            {option.label}
          </b>
          {option.detail !== undefined && <small>{option.detail}</small>}
        </button>
      ))}
    </div>
  );
}

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  options: readonly SelectOption[];
  compact?: boolean;
}

function unknownValue(value: SelectProps["value"], options: readonly SelectOption[]) {
  return typeof value === "string" &&
    value !== "" &&
    !options.some((option) => option.value === value)
    ? value
    : null;
}

export function Select({ options, compact = false, className, ...props }: SelectProps) {
  const unknown = unknownValue(props.value ?? props.defaultValue, options);
  return (
    <select
      className={[styles.formControlsSelect, compact && styles.formControlsCompact, className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {unknown !== null && <option value={unknown}>{unknown}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
