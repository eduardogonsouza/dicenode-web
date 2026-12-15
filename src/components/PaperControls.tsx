import { Slider } from "@base-ui/react/slider";
import { Switch } from "@base-ui/react/switch";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { isConfirmingEnter } from "@/utils/keys";
import styles from "@/styles/components.module.scss";
import { NumberField } from "./NumberField";

export const inputClass = styles.paperControlsInput;

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode; name?: string }[];
  onChange: (value: T) => void;
  swatches?: boolean;
  wide?: boolean;
  tiles?: boolean;
  square?: boolean;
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
  wide,
  tiles,
  square,
}: ChoiceProps<T>) {
  return (
    <ToggleGroup
      className={styles.paperControlsChoice}
      data-swatches={swatches || undefined}
      data-wide={wide || tiles || undefined}
      data-tiles={tiles || undefined}
      data-square={square || undefined}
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
          className={
            swatches
              ? styles.paperControlsSwatchItem
              : `${styles.paperControlsChoiceItem} pointer-coarse:min-h-11`
          }
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export function Swatch({ color }: { color: string }) {
  return <span className={styles.paperControlsSwatch} style={{ background: color }} />;
}

export function Range({ label, value, min, max, step, onChange, onCommit }: RangeProps) {
  return (
    <Slider.Root
      className={styles.paperControlsSlider}
      value={value}
      min={min}
      max={max}
      step={step}
      onValueChange={onChange}
      onValueCommitted={onCommit}
    >
      <Slider.Control className={`${styles.paperControlsSliderControl} pointer-coarse:h-11`}>
        <Slider.Track className={styles.paperControlsTrack}>
          <Slider.Indicator className={styles.paperControlsIndicator} />
          <Slider.Thumb
            className={`${styles.paperControlsThumb} pointer-coarse:size-[22px]`}
            aria-label={label}
          />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}

export function Row({ label, children, stack }: RowProps) {
  const id = useId();
  return (
    <div className={styles.paperControlsRow} data-stack={stack || undefined}>
      <label className={styles.paperControlsRowLabel} htmlFor={id}>
        {label}
      </label>
      {children(id)}
    </div>
  );
}

function commitOnEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (isConfirmingEnter(event)) {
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
          className={styles.paperControlsInput}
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
        <NumberField
          id={id}
          className={`${styles.paperControlsInput} ${styles.paperControlsNumberInput}`}
          value={value}
          min={min}
          max={max}
          step={step}
          onCommit={onCommit}
        />
      )}
    </Row>
  );
}

export function SwitchRow({ label, checked, onChange }: SwitchRowProps) {
  return (
    <Row label={label}>
      {(id) => (
        <Switch.Root
          id={id}
          className={`${styles.paperControlsSwitch} pointer-coarse:before:absolute pointer-coarse:before:inset-x-[-6px] pointer-coarse:before:inset-y-[-14px] pointer-coarse:before:content-['']`}
          checked={checked}
          onCheckedChange={onChange}
        >
          <Switch.Thumb className={styles.paperControlsSwitchThumb} />
        </Switch.Root>
      )}
    </Row>
  );
}

function ColorField({ id, value, onCommit }: { id: string } & Omit<ColorRowProps, "label">) {
  const ref = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);

  if (value !== shown) {
    setShown(value);
    setDraft(value);
  }

  useEffect(() => {
    const input = ref.current;
    if (!input) {
      return;
    }
    const commit = () => {
      if (input.value !== value) {
        onCommit(input.value);
      }
    };
    input.addEventListener("change", commit);
    return () => input.removeEventListener("change", commit);
  }, [value, onCommit]);

  return (
    <input
      ref={ref}
      id={id}
      type="color"
      className={styles.paperControlsColor}
      value={draft}
      onChange={(event) => setDraft(event.currentTarget.value)}
    />
  );
}

export function ColorRow({ label, value, onCommit }: ColorRowProps) {
  return (
    <Row label={label}>{(id) => <ColorField id={id} value={value} onCommit={onCommit} />}</Row>
  );
}

function LiveRange({ label, value, min, max, step, format, onCommit }: RangeRowProps) {
  const [draft, setDraft] = useState(value);
  return (
    <div className={styles.paperControlsRow} data-stack>
      <span className={styles.paperControlsRowLabel}>{label}</span>
      <div className={styles.paperControlsSliderRow}>
        <Range
          label={label}
          value={draft}
          min={min}
          max={max}
          step={step}
          onChange={setDraft}
          onCommit={onCommit}
        />
        <span className={styles.paperControlsValue}>{format(draft)}</span>
      </div>
    </div>
  );
}

export function RangeRow(props: RangeRowProps) {
  return <LiveRange key={props.value} {...props} />;
}
