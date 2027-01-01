import { Slider } from "@base-ui/react/slider";
import { Switch } from "@base-ui/react/switch";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useDraft } from "@/hooks/useDraft";
import { isConfirmingEnter } from "@/utils/keys";
import { NumberField } from "./NumberField";

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode; name?: string }[];
  onChange: (value: T) => void;
  swatches?: boolean;
  wide?: boolean;
  grid?: boolean;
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
  valueText?: string;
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

type ChoiceLook = Pick<ChoiceProps<string>, "swatches" | "tiles" | "wide" | "grid" | "square">;

function ChoiceItem({ className, ...props }: ComponentProps<typeof Toggle>) {
  return (
    <Toggle
      className={`text-muted bg-transparent border-0 rounded-sm cursor-pointer pointer-coarse:min-h-11 transition-colors duration-(--duration-state) ease-(--ease-out) hover:not-data-pressed:text-text hover:not-data-pressed:bg-[#000] data-pressed:text-text data-pressed:not-hover:bg-brand-soft data-pressed:hover:bg-[#b026ff40] data-pressed:shadow-[inset_0_0_0_1px_var(--brand)] data-pressed:[&_svg]:text-brand-ink focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2 ${className}`}
      {...props}
    />
  );
}

function choiceLook({ swatches, tiles, wide, grid, square }: ChoiceLook) {
  if (swatches) return "swatches";
  if (tiles) return "tiles";
  if (grid) return "grid";
  if (wide) return "wide";
  return square ? "square" : "plain";
}

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
  swatches,
  wide,
  grid,
  tiles,
  square,
}: ChoiceProps<T>) {
  const look = choiceLook({ swatches, tiles, wide, grid, square });
  const Item = look === "swatches" ? Toggle : ChoiceItem;
  return (
    <ToggleGroup
      className={[
        look === "swatches" && "flex flex-wrap gap-0.5 max-w-full",
        look === "tiles" &&
          "grid grid-flow-col auto-cols-[minmax(0,1fr)] gap-1 w-full p-[3px] bg-bg border border-line-strong rounded-md",
        look === "grid" &&
          "grid grid-cols-2 xs:grid-flow-col xs:auto-cols-[minmax(0,1fr)] gap-0.5 w-full p-[3px] bg-bg border border-line-strong rounded-md",
        (look === "wide" || look === "square") &&
          "grid grid-flow-col auto-cols-[minmax(0,1fr)] gap-0.5 w-full p-[3px] bg-bg border border-line-strong rounded-md",
        look === "plain" &&
          "flex flex-[0_1_auto] flex-wrap gap-0.5 max-w-full p-[3px] bg-bg border border-line rounded-md",
      ]
        .filter(Boolean)
        .join(" ")}
      data-wide={wide || grid || tiles || undefined}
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
        <Item
          key={option.value}
          value={option.value}
          aria-label={option.name}
          className={[
            look === "swatches" &&
              "group/swatch grid place-items-center size-7 p-0 bg-transparent border-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2",
            look === "tiles" &&
              "inline-flex flex-col items-center justify-center gap-2 min-w-0 min-h-10 px-1 py-2 [font:600_var(--text-xs)/1.15_var(--font-sans)] text-center text-balance [&_svg]:flex-none [&_svg]:size-4",
            (look === "wide" || look === "grid") &&
              "inline-flex items-center justify-center gap-1.5 min-w-0 min-h-10 px-2 py-1 [font:600_var(--text-sm)/1.15_var(--font-sans)] text-center text-balance [&_svg]:flex-none [&_svg]:size-4",
            look === "square" &&
              "grid place-items-center min-w-0 min-h-9 p-0 [font:600_var(--text-sm)/1_var(--font-sans)]",
            look === "plain" &&
              "inline-flex flex-[1_0_auto] items-center justify-center gap-[7px] min-h-8 px-3 [font:600_var(--text-md)/1_var(--font-sans)] whitespace-nowrap [&_svg]:flex-none [&_svg]:size-4.5",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {option.label}
        </Item>
      ))}
    </ToggleGroup>
  );
}

export function Swatch({ color }: { color: string }) {
  return (
    <span
      className="size-[18px] border border-line-strong rounded-full transition-transform duration-(--duration-state) ease-(--ease-out) group-hover/swatch:scale-112 group-data-pressed/swatch:outline-2 group-data-pressed/swatch:outline-solid group-data-pressed/swatch:outline-brand group-data-pressed/swatch:outline-offset-2"
      style={{ background: color }}
    />
  );
}

export function Range({ label, value, min, max, step, onChange, onCommit, valueText }: RangeProps) {
  return (
    <Slider.Root
      className="flex-[1_1_110px] min-w-[90px]"
      thumbAlignment="edge-client-only"
      value={value}
      min={min}
      max={max}
      step={step}
      onValueChange={onChange}
      onValueCommitted={onCommit}
    >
      <Slider.Control className="flex items-center h-7 touch-none pointer-coarse:h-11">
        <Slider.Track className="relative w-full h-2 bg-text rounded-(--radius-pill)">
          <Slider.Indicator className="h-full bg-brand rounded-(--radius-pill)" />
          <Slider.Thumb
            className="size-4 bg-brand rounded-full has-focus-visible:[outline:2px_solid_var(--brand)] has-focus-visible:outline-offset-2 pointer-coarse:size-5"
            aria-label={label}
            getAriaValueText={valueText ? () => valueText : undefined}
          />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}

export function Row({ label, children, stack }: RowProps) {
  const id = useId();
  return (
    <RowBox data-stack={stack || undefined}>
      <label className="[font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted" htmlFor={id}>
        {label}
      </label>
      {children(id)}
    </RowBox>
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
        <PaperInput
          key={value}
          id={id}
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
        <PaperNumber
          id={id}
          data-number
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

export function PaperSwitch(props: ComponentProps<typeof Switch.Root>) {
  return (
    <Switch.Root
      className="focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 relative flex-none w-11 h-6 p-0 bg-bg border-2 border-line-strong rounded-full [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] not-data-checked:hover:bg-[#000] not-data-checked:hover:border-muted data-checked:not-hover:bg-brand data-checked:not-hover:border-brand data-checked:hover:bg-brand-dark data-checked:hover:border-brand-dark pointer-coarse:before:absolute pointer-coarse:before:inset-x-[-6px] pointer-coarse:before:inset-y-[-14px] pointer-coarse:before:content-['']"
      {...props}
    >
      <Switch.Thumb className="absolute top-0.5 left-0.5 size-4 bg-muted rounded-full [transition:translate_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] in-data-checked:bg-on-brand in-data-checked:translate-x-5" />
    </Switch.Root>
  );
}

export function SwitchRow({ label, checked, onChange }: SwitchRowProps) {
  return (
    <Row label={label}>
      {(id) => <PaperSwitch id={id} checked={checked} onCheckedChange={onChange} />}
    </Row>
  );
}

function ColorField({ id, value, onCommit }: { id: string } & Omit<ColorRowProps, "label">) {
  const ref = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useDraft(value);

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
      className="w-[38px] h-[26px] p-0 bg-transparent border border-line-strong rounded-sm focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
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

export function RangeRow({ label, value, min, max, step, format, onCommit }: RangeRowProps) {
  const [draft, setDraft] = useDraft(value);
  return (
    <RowBox data-stack>
      <span className="[font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted">{label}</span>
      <div className="flex items-center gap-2">
        <Range
          label={label}
          value={draft}
          min={min}
          max={max}
          step={step}
          onChange={setDraft}
          onCommit={onCommit}
        />
        <span className="min-w-[42px] [font-family:var(--font-sans)] text-[length:var(--text-xs)] font-bold leading-none text-right tabular-nums">
          {format(draft)}
        </span>
      </div>
    </RowBox>
  );
}

function RowBox({ children, ...props }: ComponentProps<"div">) {
  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 min-h-[26px] not-data-stack:has-[>input:not([aria-hidden=true],[data-number],[type=color]),>textarea,>select]:grid-cols-[auto_minmax(0,1fr)] not-data-stack:has-[>input:not([aria-hidden=true],[data-number],[type=color]),>textarea,>select]:[&>label]:whitespace-nowrap data-stack:grid-cols-1 data-stack:gap-[3px]"
      {...props}
    >
      {children}
    </div>
  );
}

export function PaperInput(props: ComponentProps<"input">) {
  return (
    <input
      className="[font:500_var(--text-lg)/1.5_var(--font-sans)] text-text bg-bg border border-line rounded-md caret-brand [transition:border-color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] placeholder:text-muted hover:enabled:not-focus-visible:not-[[readonly]]:bg-[#000] hover:enabled:not-focus-visible:not-[[readonly]]:border-muted focus-visible:border-transparent focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:text-(--disabled-text) disabled:bg-(--disabled-bg) disabled:border-transparent w-full h-[30px] min-w-0 py-0 px-1.5 [textarea&]:h-auto [textarea&]:min-h-[76px] [textarea&]:py-1.5 [textarea&]:px-2 [textarea&]:leading-[1.4] [textarea&]:resize-y [&:is([type=number],[data-number])]:w-[74px] [&[type=number]]:text-right [&:is([type=number],[data-number])]:tabular-nums [&[type=number]]:[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0"
      {...props}
    />
  );
}

export function PaperTextarea(props: ComponentProps<"textarea">) {
  return (
    <textarea
      className="[font:500_var(--text-lg)/1.5_var(--font-sans)] text-text bg-bg border border-line rounded-md caret-brand [transition:border-color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] placeholder:text-muted hover:enabled:not-focus-visible:not-[[readonly]]:bg-[#000] hover:enabled:not-focus-visible:not-[[readonly]]:border-muted focus-visible:border-transparent focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:text-(--disabled-text) disabled:bg-(--disabled-bg) disabled:border-transparent w-full h-[30px] min-w-0 py-0 px-1.5 [textarea&]:h-auto [textarea&]:min-h-[76px] [textarea&]:py-1.5 [textarea&]:px-2 [textarea&]:leading-[1.4] [textarea&]:resize-y [&:is([type=number],[data-number])]:w-[74px] [&[type=number]]:text-right [&:is([type=number],[data-number])]:tabular-nums [&[type=number]]:[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0"
      {...props}
    />
  );
}

export function PaperNumber(props: ComponentProps<typeof NumberField>) {
  return (
    <NumberField
      className="[font:500_var(--text-lg)/1.5_var(--font-sans)] text-text bg-bg border border-line rounded-md caret-brand [transition:border-color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] placeholder:text-muted hover:enabled:not-focus-visible:not-[[readonly]]:bg-[#000] hover:enabled:not-focus-visible:not-[[readonly]]:border-muted focus-visible:border-transparent focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:text-(--disabled-text) disabled:bg-(--disabled-bg) disabled:border-transparent w-full h-[30px] min-w-0 py-0 px-1.5 [textarea&]:h-auto [textarea&]:min-h-[76px] [textarea&]:py-1.5 [textarea&]:px-2 [textarea&]:leading-[1.4] [textarea&]:resize-y [&:is([type=number],[data-number])]:w-[74px] [&[type=number]]:text-right [&:is([type=number],[data-number])]:tabular-nums [&[type=number]]:[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0"
      {...props}
    />
  );
}
