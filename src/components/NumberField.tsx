import { useState, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { isConfirmingEnter } from "@/utils/keys";
import { FieldInput } from "./FieldInput";
import { Stepper } from "./Stepper";

interface NumberBounds {
  min?: number;
  max?: number;
}

function readNumber(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  if (!trimmed) {
    return null;
  }
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

function clampNumber(value: number, { min, max }: NumberBounds): number {
  return Math.min(
    max ?? Number.POSITIVE_INFINITY,
    Math.max(min ?? Number.NEGATIVE_INFINITY, value),
  );
}

function withinBounds(value: number, bounds: NumberBounds): boolean {
  return clampNumber(value, bounds) === value;
}

type NativeProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "step" | "inputMode"
>;

interface NumberFieldProps extends NativeProps {
  value: number | null;
  onCommit: (value: number) => void;
  onClear?: () => void;
  min?: number;
  max?: number;
  step?: number;
  live?: boolean;
  stepLabel?: string;
}

const format = (value: number | null) => (value === null ? "" : String(value));

export function NumberField({
  value,
  onCommit,
  onClear,
  min,
  max,
  step = 1,
  live = false,
  stepLabel,
  className,
  ...input
}: NumberFieldProps) {
  const [draft, setDraft] = useState(format(value));
  const [shown, setShown] = useState(value);
  const bounds = { min, max };

  if (value !== shown) {
    setShown(value);
    if (readNumber(draft) !== value) {
      setDraft(format(value));
    }
  }

  const offer = (next: number) => {
    if (next !== value) {
      onCommit(next);
    }
  };

  const change = (text: string) => {
    setDraft(text);
    const parsed = readNumber(text);
    if (live && parsed !== null && withinBounds(parsed, bounds)) {
      offer(parsed);
    }
  };

  const settle = () => {
    const parsed = readNumber(draft);
    if (parsed === null) {
      if (onClear && value !== null) {
        onClear();
      } else {
        setDraft(format(value));
      }
      return;
    }
    const next = clampNumber(parsed, bounds);
    setDraft(format(next));
    offer(next);
  };

  const current = readNumber(draft) ?? value ?? 0;

  const nudge = (direction: 1 | -1, commit = live) => {
    const next = clampNumber(current + direction * step, bounds);
    setDraft(format(next));
    if (commit) {
      offer(next);
    }
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isConfirmingEnter(event)) {
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      setDraft(format(value));
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      nudge(event.key === "ArrowUp" ? 1 : -1);
    }
  };

  const numberInput = (
    <FieldInput
      {...input}
      type="text"
      inputMode={min !== undefined && min >= 0 ? "numeric" : "text"}
      autoComplete="off"
      data-stepped={!!stepLabel || undefined}
      className={[
        "[:where(&)]:min-w-0 [:where(&)]:text-right tabular-nums data-stepped:w-[7ch] data-stepped:h-[var(--control-height,32px)] data-stepped:py-0 data-stepped:px-[var(--space-1)] data-stepped:text-center data-stepped:rounded-sm",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      value={draft}
      onChange={(event) => change(event.currentTarget.value)}
      onBlur={settle}
      onKeyDown={handleKey}
    />
  );

  if (!stepLabel) {
    return numberInput;
  }

  return (
    <Stepper
      label={stepLabel}
      canLower={!input.disabled && current > (min ?? Number.NEGATIVE_INFINITY)}
      canRaise={!input.disabled && current < (max ?? Number.POSITIVE_INFINITY)}
      onLower={() => nudge(-1, true)}
      onRaise={() => nudge(1, true)}
    >
      {numberInput}
    </Stepper>
  );
}
