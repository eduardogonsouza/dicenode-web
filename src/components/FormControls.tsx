import type { CSSProperties, ReactNode, SelectHTMLAttributes } from "react";
import { NumberField } from "./NumberField";
import { Choice } from "./PaperControls";
import { FieldInput, FieldTextarea } from "./FieldInput";
import { RichField } from "@/components/RichField";

export type FormValues = Record<string, string>;
export type SetValue = (key: string, value: string) => void;

interface BoundProps {
  label: string;
  field: string;
  values: FormValues;
  onSet: SetValue;
}

export function Dot({ color }: { color: string }) {
  return (
    <span
      className="size-2 flex-none rounded-full bg-[var(--dot)]"
      style={{ "--dot": color } as CSSProperties}
      aria-hidden="true"
    />
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5 min-w-0">
      <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">{label}</span>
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
            <span className="inline-flex items-center gap-1.5">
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
      <FieldInput
        aria-label={label}
        className="w-full py-2 px-3 resize-y"
        value={values[field] ?? ""}
        placeholder={placeholder}
        onChange={(event) => onSet(field, event.target.value)}
      />
      <div className="flex flex-wrap gap-1.5">
        {helpers.map((helper) => (
          <button
            key={helper}
            type="button"
            className="py-[3px] px-2 border border-solid border-line bg-transparent text-muted cursor-pointer [font:600_var(--text-xs)/1.2_var(--font-sans)] aria-pressed:border-line-strong aria-pressed:not-hover:bg-brand aria-pressed:text-on-brand not-aria-pressed:hover:bg-hover not-aria-pressed:hover:border-muted aria-pressed:hover:bg-brand-dark focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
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
    className: "w-full py-2 px-3 resize-y",
    value: values[field] ?? "",
    required,
    placeholder,
  };
  return (
    <Field label={label}>
      {long === "plain" ? (
        <FieldTextarea
          {...shared}
          rows={4}
          onChange={(event) => onSet(field, event.target.value)}
        />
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
    <div
      className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,112px),1fr))] gap-1.5"
      role="group"
      aria-label={label}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="grid content-center gap-0.5 justify-items-center min-h-11 py-[9px] px-1.5 border border-solid border-line-strong rounded-md bg-raised text-text text-center cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] [&_b]:inline-flex [&_b]:items-center [&_b]:gap-1.5 [&_b]:[font:600_var(--text-md)/1.2_var(--font-sans)] [&_small]:[font:500_var(--text-xs)/1.2_var(--font-sans)] [&_small]:text-muted [&_svg]:text-brand-ink enabled:data-muted:not-aria-pressed:text-muted enabled:data-muted:not-aria-pressed:not-hover:border-line enabled:aria-pressed:not-hover:bg-brand-soft enabled:aria-pressed:border-transparent aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] disabled:cursor-default disabled:text-muted disabled:bg-transparent disabled:border-dashed disabled:border-line enabled:not-aria-pressed:hover:bg-hover-raised enabled:not-aria-pressed:hover:border-muted enabled:aria-pressed:hover:bg-[#b026ff40] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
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
      data-compact={compact || undefined}
      className={[
        "[:where(&)]:[font:500_var(--text-lg)/1.5_var(--font-sans)] [:where(&)]:text-text [:where(&)]:bg-bg [:where(&)]:border [:where(&)]:border-solid [:where(&)]:border-line-strong [:where(&)]:rounded-md caret-brand [transition:border-color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] placeholder:text-muted [:where(&:enabled:not(:focus-visible,[readonly]))]:hover:bg-[#000] [:where(&:enabled:not(:focus-visible,[readonly]))]:hover:border-muted [:where(&)]:focus-visible:border-transparent focus-visible:[outline:2px_solid_var(--brand)] [:where(&)]:focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:text-[color:var(--disabled-text)] disabled:bg-[var(--disabled-bg)] disabled:border-transparent",
        "max-w-full min-w-0 [:where(&)]:h-[var(--field-height,40px)] [:where(&)]:pl-[var(--field-pad,12px)] scheme-dark cursor-pointer data-compact:[--field-height:30px] data-compact:[--field-pad:6px]",
        className,
      ]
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
