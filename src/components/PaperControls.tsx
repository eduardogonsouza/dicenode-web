import { PAPER_CONTROLS_SWITCH, PAPER_CONTROLS_SWITCH_THUMB } from "./settingsClasses";
import { Slider } from "@base-ui/react/slider";
import { Switch } from "@base-ui/react/switch";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { isConfirmingEnter } from "@/utils/keys";
import { NumberField } from "./NumberField";

const PAPER_CONTROLS_SLIDER = "flex-[1_1_110px] min-w-[90px]";
const PAPER_CONTROLS_SLIDER_CONTROL = "flex items-center h-7 touch-none pointer-coarse:h-11";
const PAPER_CONTROLS_TRACK = "relative w-full h-0.5 bg-line";
const PAPER_CONTROLS_INDICATOR = "h-full bg-text";
const PAPER_CONTROLS_THUMB =
  "size-3.5 bg-bg border-2 border-line-strong rounded-full has-focus-visible:[outline:2px_solid_var(--brand)] has-focus-visible:outline-offset-2 pointer-coarse:size-[22px]";
const PAPER_CONTROLS_ROW =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 min-h-[26px] not-data-stack:has-[>input:not([aria-hidden=true],[data-number],[type=color]),>textarea,>select]:grid-cols-[auto_minmax(0,1fr)] not-data-stack:has-[>input:not([aria-hidden=true],[data-number],[type=color]),>textarea,>select]:[&>label]:whitespace-nowrap data-stack:grid-cols-1 data-stack:gap-[3px]";
const PAPER_CONTROLS_ROW_LABEL = "[font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted";
const PAPER_CONTROLS_COLOR =
  "w-[38px] h-[26px] p-0 bg-transparent border border-line-strong rounded-sm focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const PAPER_CONTROLS_VALUE =
  "min-w-[42px] [font-family:var(--font-sans)] text-[length:var(--text-xs)] font-bold leading-none text-right tabular-nums";
const PAPER_CONTROLS_SLIDER_ROW = "flex items-center gap-2";

export const inputClass =
  "[font:500_var(--text-lg)/1.5_var(--font-sans)] text-text bg-bg border border-line rounded-md caret-brand [transition:border-color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] placeholder:text-muted hover:enabled:not-focus-visible:not-[[readonly]]:bg-[#000] hover:enabled:not-focus-visible:not-[[readonly]]:border-muted focus-visible:border-transparent focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:text-(--disabled-text) disabled:bg-(--disabled-bg) disabled:border-transparent w-full h-[30px] min-w-0 py-0 px-1.5 [textarea&]:h-auto [textarea&]:min-h-[76px] [textarea&]:py-1.5 [textarea&]:px-2 [textarea&]:leading-[1.4] [textarea&]:resize-y [&:is([type=number],[data-number])]:w-[74px] [&[type=number]]:text-right [&:is([type=number],[data-number])]:tabular-nums [&[type=number]]:[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0";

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
  maxLength?: number;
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

const CHOICE_GROUP =
  "flex flex-[0_1_auto] flex-wrap gap-0.5 max-w-full p-[3px] bg-bg border border-line rounded-md";
const CHOICE_GRID =
  "grid grid-flow-col auto-cols-[minmax(0,1fr)] gap-0.5 w-full p-[3px] bg-bg border border-line-strong rounded-md";
const CHOICE_TILES =
  "grid grid-flow-col auto-cols-[minmax(0,1fr)] gap-1 w-full p-[3px] bg-bg border border-line-strong rounded-md";
const SWATCH_GROUP = "flex flex-wrap gap-0.5 max-w-full";

const CHOICE_ITEM_STATE = [
  "text-muted bg-transparent border-0 rounded-sm cursor-pointer pointer-coarse:min-h-11",
  "transition-colors duration-(--duration-state) ease-(--ease-out)",
  "hover:not-data-pressed:text-text hover:not-data-pressed:bg-[#000]",
  "data-pressed:text-text data-pressed:not-hover:bg-brand-soft data-pressed:hover:bg-[#b026ff40]",
  "data-pressed:shadow-[inset_0_0_0_1px_var(--brand)] data-pressed:[&_svg]:text-brand-ink",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2",
].join(" ");
const CHOICE_ITEM_PLAIN =
  "flex-[1_0_auto] min-h-[30px] px-3 [font:600_var(--text-sm)/1_var(--font-sans)]";
const CHOICE_ITEM_WIDE =
  "inline-flex items-center justify-center gap-1.5 min-w-0 min-h-10 px-2 py-1 [font:600_var(--text-sm)/1.15_var(--font-sans)] text-center text-balance [&_svg]:flex-none [&_svg]:size-4";
const CHOICE_ITEM_TILE =
  "inline-flex flex-col items-center justify-center gap-2 min-w-0 min-h-10 px-1 py-2 [font:600_var(--text-xs)/1.15_var(--font-sans)] text-center text-balance [&_svg]:flex-none [&_svg]:size-4";
const CHOICE_ITEM_SQUARE =
  "grid place-items-center min-w-0 min-h-9 p-0 [font:600_var(--text-sm)/1_var(--font-sans)]";
const SWATCH_ITEM =
  "group/swatch grid place-items-center size-7 p-0 bg-transparent border-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2";
const SWATCH =
  "size-[18px] border border-line-strong rounded-full transition-transform duration-(--duration-state) ease-(--ease-out) group-hover/swatch:scale-112 group-data-pressed/swatch:outline-2 group-data-pressed/swatch:outline-solid group-data-pressed/swatch:outline-brand group-data-pressed/swatch:outline-offset-2";

function choiceClasses(swatches?: boolean, wide?: boolean, tiles?: boolean, square?: boolean) {
  if (swatches) return { group: SWATCH_GROUP, item: SWATCH_ITEM };
  if (tiles) return { group: CHOICE_TILES, item: `${CHOICE_ITEM_STATE} ${CHOICE_ITEM_TILE}` };
  if (wide) return { group: CHOICE_GRID, item: `${CHOICE_ITEM_STATE} ${CHOICE_ITEM_WIDE}` };
  if (square) return { group: CHOICE_GRID, item: `${CHOICE_ITEM_STATE} ${CHOICE_ITEM_SQUARE}` };
  return { group: CHOICE_GROUP, item: `${CHOICE_ITEM_STATE} ${CHOICE_ITEM_PLAIN}` };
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
  const classes = choiceClasses(swatches, wide, tiles, square);
  return (
    <ToggleGroup
      className={classes.group}
      data-wide={wide || tiles || undefined}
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
          className={classes.item}
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export function Swatch({ color }: { color: string }) {
  return <span className={SWATCH} style={{ background: color }} />;
}

export function Range({ label, value, min, max, step, onChange, onCommit }: RangeProps) {
  return (
    <Slider.Root
      className={PAPER_CONTROLS_SLIDER}
      value={value}
      min={min}
      max={max}
      step={step}
      onValueChange={onChange}
      onValueCommitted={onCommit}
    >
      <Slider.Control className={PAPER_CONTROLS_SLIDER_CONTROL}>
        <Slider.Track className={PAPER_CONTROLS_TRACK}>
          <Slider.Indicator className={PAPER_CONTROLS_INDICATOR} />
          <Slider.Thumb className={PAPER_CONTROLS_THUMB} aria-label={label} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}

export function Row({ label, children, stack }: RowProps) {
  const id = useId();
  return (
    <div className={PAPER_CONTROLS_ROW} data-stack={stack || undefined}>
      <label className={PAPER_CONTROLS_ROW_LABEL} htmlFor={id}>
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

export function TextInput({ label, value, onCommit, stack, maxLength }: TextInputProps) {
  const [typed, setTyped] = useState<number | null>(null);
  const counter = maxLength ? ` (${typed ?? value.length}/${maxLength})` : "";
  return (
    <Row label={`${label}${counter}`} stack={stack}>
      {(id) => (
        <input
          key={value}
          id={id}
          className={inputClass}
          defaultValue={value}
          maxLength={maxLength}
          onChange={maxLength ? (event) => setTyped(event.currentTarget.value.length) : undefined}
          onKeyDown={commitOnEnter}
          onBlur={(event) => {
            setTyped(null);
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
          data-number
          className={inputClass}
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
          className={PAPER_CONTROLS_SWITCH}
          checked={checked}
          onCheckedChange={onChange}
        >
          <Switch.Thumb className={PAPER_CONTROLS_SWITCH_THUMB} />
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
      className={PAPER_CONTROLS_COLOR}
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
    <div className={PAPER_CONTROLS_ROW} data-stack>
      <span className={PAPER_CONTROLS_ROW_LABEL}>{label}</span>
      <div className={PAPER_CONTROLS_SLIDER_ROW}>
        <Range
          label={label}
          value={draft}
          min={min}
          max={max}
          step={step}
          onChange={setDraft}
          onCommit={onCommit}
        />
        <span className={PAPER_CONTROLS_VALUE}>{format(draft)}</span>
      </div>
    </div>
  );
}

export function RangeRow(props: RangeRowProps) {
  return <LiveRange key={props.value} {...props} />;
}
