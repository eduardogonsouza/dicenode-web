import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { RollResult } from "@/types/dice";
import { formatModifier, keptDice, totalUnit } from "@/utils/dice/dice";

interface RollReadoutProps {
  roll: RollResult;
  label?: string;
  critical?: boolean;
  riskName?: string;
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
  riskName = "Tensão",
  className,
  children,
}: RollReadoutProps) {
  const kept = keptDice(roll);
  const unit = totalUnit(roll);
  const marksKept = !unit && kept.includes(false);
  const firstRisk = roll.riskDice ? roll.rolls.length - roll.riskDice : null;
  const id = rollId(roll);
  return (
    <div
      className={`flex items-center gap-3 text-text bg-raised motion-safe:not-in-data-reduce-motion:animate-roll-in ${className ?? ""}`}
    >
      <p
        className="flex flex-1 flex-wrap items-center gap-y-1.5 gap-x-3.5 m-0 [font:400_var(--text-sm)/1.3_var(--font-sans)]"
        aria-live="polite"
      >
        {label && <span className="font-bold">{label}</span>}
        <strong
          key={`total-${id}`}
          className="inline-block [font:400_var(--text-roll-result)/1_var(--font-stencil)] motion-safe:not-in-data-reduce-motion:animate-roll-total"
          style={{ "--roll-delay": `${80 + roll.rolls.length * 50}ms` } as CSSProperties}
        >
          {roll.total}
        </strong>
        {unit && (
          <span className="-ml-2 [font:700_var(--text-lg)/1.3_var(--font-sans)]">{unit}</span>
        )}
        <span className="flex flex-wrap items-center gap-1.5">
          {roll.rolls.map((value, index) => (
            <Fragment key={`${id}-${index}`}>
              {index === firstRisk && (
                <span className="not-first:ml-1.5 font-semibold text-muted">{riskName}</span>
              )}
              <span
                className={`grid place-items-center min-w-[30px] h-[30px] py-0 px-1 [font:400_var(--text-touch)/1_var(--font-stencil)] border border-line rounded-sm data-[state=kept]:text-text data-[state=kept]:bg-surface data-[state=dropped]:[--die-opacity:0.45] motion-reduce:data-[state=dropped]:opacity-45 motion-safe:in-data-reduce-motion:data-[state=dropped]:opacity-45 data-[state=dropped]:line-through motion-safe:not-in-data-reduce-motion:animate-roll-die even:[--die-angle:140deg] data-critical:bg-brand! data-critical:text-on-brand! data-critical:border-brand data-hit:bg-text data-hit:text-bg data-hit:border-text data-risk:border-dashed data-risk:border-muted data-lost:text-danger data-lost:border-danger`}
                data-hit={(unit && kept[index]) || undefined}
                data-risk={(firstRisk !== null && index >= firstRisk && !kept[index]) || undefined}
                data-lost={(firstRisk !== null && index >= firstRisk && value === 1) || undefined}
                data-critical={(critical && kept[index]) || undefined}
                data-state={marksKept ? (kept[index] ? "kept" : "dropped") : undefined}
                style={{ "--roll-delay": `${index * 50}ms` } as CSSProperties}
              >
                {value}
              </span>
            </Fragment>
          ))}
          {roll.modifier !== 0 && (
            <span className="[font:400_var(--text-touch)/1_var(--font-stencil)]">
              {formatModifier(roll.modifier)}
            </span>
          )}
        </span>
      </p>
      {children}
    </div>
  );
}
