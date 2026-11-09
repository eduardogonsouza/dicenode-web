import { Slider } from "@base-ui/react/slider";
import { Switch } from "@base-ui/react/switch";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import styles from "./PaperControls.module.css";

export const inputClass = styles.input;

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode; name?: string }[];
  onChange: (value: T) => void;
  swatches?: boolean;
}

interface RangeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}

interface RowProps {
  label: string;
  children: (id: string) => ReactNode;
  stack?: boolean;
}

interface TextInputProps {
  label: string;
  value: string;
  onCommit: (value: string) => void;
  stack?: boolean;
}

interface NumberInputProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onCommit: (value: number) => void;
}

interface SwitchRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

interface ColorRowProps {
  label: string;
  value: string;
  onCommit: (value: string) => void;
}

interface RangeRowProps extends Omit<RangeProps, "onChange"> {
  format: (value: number) => string;
  onCommit: (value: number) => void;
}

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
  swatches,
}: ChoiceProps<T>) {
  return (
    <ToggleGroup
      className={styles.choice}
      data-swatches={swatches || undefined}
      aria-label={label}
      value={[value]}
      onValueChange={(next) => {
        const [picked] = next;
        if (picked) {
          onChange(picked as T);
        }
      }}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          aria-label={option.name}
          className={swatches ? styles.swatchItem : styles.choiceItem}
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export function Swatch({ color }: { color: string }) {
  return <span className={styles.swatch} style={{ background: color }} />;
}

export function Range({ label, value, min, max, step, onChange, onCommit }: RangeProps) {
  return (
    <Slider.Root
      className={styles.slider}
      value={value}
      min={min}
      max={max}
      step={step}
      onValueChange={onChange}
      onValueCommitted={onCommit}
    >
      <Slider.Control className={styles.sliderControl}>
        <Slider.Track className={styles.track}>
          <Slider.Indicator className={styles.indicator} />
          <Slider.Thumb className={styles.thumb} aria-label={label} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}

export function ActionLink({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button type="button" className={styles.action} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Row({ label, children, stack }: RowProps) {
  const id = useId();
  return (
    <div className={styles.row} data-stack={stack || undefined}>
      <label className={styles.rowLabel} htmlFor={id}>
        {label}
      </label>
      {children(id)}
    </div>
  );
}

function commitOnEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === "Enter") {
    event.currentTarget.blur();
  }
}

export function TextInput({ label, value, onCommit, stack }: TextInputProps) {
  return (
    <Row label={label} stack={stack}>
      {(id) => (
        <input
          key={value}
          id={id}
          className={styles.input}
          defaultValue={value}
          onKeyDown={commitOnEnter}
          onBlur={(event) => {
            const next = event.currentTarget.value.trim();
            if (next && next !== value) {
              onCommit(next);
            } else {
              event.currentTarget.value = value;
            }
          }}
        />
      )}
    </Row>
  );
}

export function NumberInput({ label, value, min, max, step = 1, onCommit }: NumberInputProps) {
  return (
    <Row label={label}>
      {(id) => (
        <input
          key={value}
          id={id}
          type="number"
          inputMode="decimal"
          className={styles.input}
          defaultValue={value}
          min={min}
          max={max}
          step={step}
          onKeyDown={commitOnEnter}
          onBlur={(event) => {
            const next = event.currentTarget.valueAsNumber;
            if (Number.isFinite(next) && next !== value) {
              onCommit(next);
            } else {
              event.currentTarget.value = String(value);
            }
          }}
        />
      )}
    </Row>
  );
}

export function SwitchRow({ label, checked, onChange }: SwitchRowProps) {
  return (
    <Row label={label}>
      {(id) => (
        <Switch.Root id={id} className={styles.switch} checked={checked} onCheckedChange={onChange}>
          <Switch.Thumb className={styles.switchThumb} />
        </Switch.Root>
      )}
    </Row>
  );
}

export function ColorRow({ label, value, onCommit }: ColorRowProps) {
  return (
    <Row label={label}>
      {(id) => (
        <input
          key={value}
          id={id}
          type="color"
          className={styles.color}
          defaultValue={value}
          onBlur={(event) => {
            if (event.currentTarget.value !== value) {
              onCommit(event.currentTarget.value);
            }
          }}
        />
      )}
    </Row>
  );
}

function LiveRange({ label, value, min, max, step, format, onCommit }: RangeRowProps) {
  const [draft, setDraft] = useState(value);
  return (
    <div className={styles.row} data-stack>
      <span className={styles.rowLabel}>{label}</span>
      <div className={styles.sliderRow}>
        <Range
          label={label}
          value={draft}
          min={min}
          max={max}
          step={step}
          onChange={setDraft}
          onCommit={onCommit}
        />
        <span className={styles.value}>{format(draft)}</span>
      </div>
    </div>
  );
}

export function RangeRow(props: RangeRowProps) {
  return <LiveRange key={props.value} {...props} />;
}
