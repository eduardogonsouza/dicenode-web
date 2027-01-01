import type { ReactNode } from "react";
import { Stepper } from "@/components/Stepper";

export function ScoreGrid({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul
      className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-w-[760px] m-0 p-0 list-none"
      aria-label={label}
    >
      {children}
    </ul>
  );
}

interface ScoreRowProps {
  label: string;
  detail?: string;
  children: ReactNode;
}

export function ScoreRow({ label, detail, children }: ScoreRowProps) {
  return (
    <li className="flex items-center justify-between gap-3 min-h-[60px] min-w-0 py-2 px-3.5 bg-surface border border-line rounded-md">
      <span className="grid gap-0.5 min-w-0">
        <span className="[font:700_var(--text-control)/1.3_var(--font-sans)]">{label}</span>
        {detail && (
          <span className="[font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
            {detail}
          </span>
        )}
      </span>
      {children}
    </li>
  );
}

interface ScoreStepperProps {
  label: string;
  value: number;
  canLower: boolean;
  canRaise: boolean;
  onChange: (value: number) => void;
}

export function ScoreStepper({ label, value, canLower, canRaise, onChange }: ScoreStepperProps) {
  return (
    <Stepper
      label={label}
      canLower={canLower}
      canRaise={canRaise}
      onLower={() => onChange(value - 1)}
      onRaise={() => onChange(value + 1)}
    >
      <output
        className="min-w-[32px] [font:400_var(--text-vital)/1_var(--font-stencil)] text-center"
        aria-label={label}
      >
        {value}
      </output>
    </Stepper>
  );
}
