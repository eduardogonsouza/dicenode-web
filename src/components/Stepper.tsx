import { IconMinus, IconPlus } from "@tabler/icons-react";
import type { ReactNode } from "react";

const STEPPER = "inline-flex items-center gap-1";
const STEP_BUTTON =
  "grid place-items-center size-[var(--control-height,32px)] p-0 text-text bg-raised border border-solid border-line-strong rounded-sm cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] enabled:hover:bg-hover-raised enabled:hover:border-muted disabled:cursor-not-allowed disabled:text-[color:var(--disabled-text)] disabled:bg-[var(--disabled-bg)] disabled:border-line focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[15px]";

interface StepperProps {
  label: string;
  onLower: () => void;
  onRaise: () => void;
  canLower?: boolean;
  canRaise?: boolean;
  children?: ReactNode;
}

export function Stepper({
  label,
  onLower,
  onRaise,
  canLower = true,
  canRaise = true,
  children,
}: StepperProps) {
  return (
    <span className={STEPPER}>
      <button
        className={STEP_BUTTON}
        type="button"
        aria-label={`Baixar ${label}`}
        disabled={!canLower}
        onClick={onLower}
      >
        <IconMinus aria-hidden="true" />
      </button>
      {children}
      <button
        className={STEP_BUTTON}
        type="button"
        aria-label={`Subir ${label}`}
        disabled={!canRaise}
        onClick={onRaise}
      >
        <IconPlus aria-hidden="true" />
      </button>
    </span>
  );
}
