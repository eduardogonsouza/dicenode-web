import type { CSSProperties, ReactNode } from "react";
import type { RollResult } from "@/types/dice";
import { formatModifier, keptDice } from "@/utils/dice/dice";

const ROLL_READOUT_READOUT =
  "flex items-center gap-3 text-text bg-raised motion-safe:not-in-data-reduce-motion:animate-roll-in";
const ROLL_READOUT_RESULT =
  "flex flex-1 flex-wrap items-center gap-y-1.5 gap-x-3.5 m-0 [font:400_var(--text-sm)/1.3_var(--font-sans)]";
const ROLL_READOUT_LABEL = "font-bold";
const ROLL_READOUT_TOTAL =
  "inline-block [font:400_var(--text-roll-result)/1_var(--font-stencil)] motion-safe:not-in-data-reduce-motion:animate-roll-total";
const ROLL_READOUT_DICE = "flex flex-wrap items-center gap-1.5";
const ROLL_READOUT_DIE =
  "grid place-items-center min-w-[30px] h-[30px] py-0 px-1 [font:400_var(--text-touch)/1_var(--font-stencil)] border border-line rounded-sm data-[state=kept]:text-text data-[state=kept]:bg-surface data-[state=dropped]:[--die-opacity:0.45] motion-reduce:data-[state=dropped]:opacity-45 motion-safe:in-data-reduce-motion:data-[state=dropped]:opacity-45 data-[state=dropped]:line-through motion-safe:not-in-data-reduce-motion:animate-roll-die even:[--die-angle:140deg]";
const ROLL_READOUT_MODIFIER = "[font:400_var(--text-touch)/1_var(--font-stencil)]";

interface RollReadoutProps {
  roll: RollResult;
  label?: string;
  critical?: boolean;
  className?: string;
  children?: ReactNode;
}

const rollIds = new WeakMap<RollResult, number>();
let lastRollId = 0;

function rollId(roll: RollResult) {
  const known = rollIds.get(roll);
  if (known !== undefined) {
    return known;
  }
  lastRollId += 1;
  rollIds.set(roll, lastRollId);
  return lastRollId;
}

export function RollReadout({
  roll,
  label = roll.label,
  critical,
  className,
  children,
}: RollReadoutProps) {
  const kept = keptDice(roll);
  const marksKept = kept.includes(false);
  const id = rollId(roll);
  return (
    <div className={className ? `${ROLL_READOUT_READOUT} ${className}` : ROLL_READOUT_READOUT}>
      <p className={ROLL_READOUT_RESULT} aria-live="polite">
        {label && <span className={ROLL_READOUT_LABEL}>{label}</span>}
        <strong
          key={`total-${id}`}
          className={ROLL_READOUT_TOTAL}
          style={{ "--roll-delay": `${80 + roll.rolls.length * 50}ms` } as CSSProperties}
        >
          {roll.total}
        </strong>
        <span className={ROLL_READOUT_DICE}>
          {roll.rolls.map((value, index) => (
            <span
              key={`${id}-${index}`}
              className={`${ROLL_READOUT_DIE} data-critical:bg-brand! data-critical:text-on-brand! data-critical:border-brand`}
              data-critical={(critical && kept[index]) || undefined}
              data-state={marksKept ? (kept[index] ? "kept" : "dropped") : undefined}
              style={{ "--roll-delay": `${index * 50}ms` } as CSSProperties}
            >
              {value}
            </span>
          ))}
          {roll.modifier !== 0 && (
            <span className={ROLL_READOUT_MODIFIER}>{formatModifier(roll.modifier)}</span>
          )}
        </span>
      </p>
      {children}
    </div>
  );
}
