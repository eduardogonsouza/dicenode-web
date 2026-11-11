import { useState, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { isConfirmingEnter } from "@/lib/enterKey";
import { clampNumber, readNumber, withinBounds } from "@/lib/numberDraft";
import field from "@/styles/field.module.css";
import styles from "./NumberField.module.css";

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

  const nudge = (direction: 1 | -1) => {
    const next = clampNumber((readNumber(draft) ?? value ?? 0) + direction * step, bounds);
    setDraft(format(next));
    if (live) {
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

  return (
    <input
      {...input}
      type="text"
      inputMode={min !== undefined && min >= 0 ? "numeric" : "text"}
      autoComplete="off"
      className={[field.paperField, styles.number, className].filter(Boolean).join(" ")}
      value={draft}
      onChange={(event) => change(event.currentTarget.value)}
      onBlur={settle}
      onKeyDown={handleKey}
    />
  );
}
