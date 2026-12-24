import { formatModifier, keptDice, rollFromRecord } from "@/utils/dice/dice";
import type { RollRecord } from "@/types/dice";
import type { ComponentProps } from "react";

export function RollDiceValues({ record }: { record: RollRecord }) {
  const roll = rollFromRecord(record);
  const kept = keptDice(roll);
  const marksKept = kept.includes(false);
  return (
    <>
      {roll.rolls.map((value, index) => (
        <Die key={index} data-kept={(marksKept && kept[index]) || undefined}>
          {value}
        </Die>
      ))}
      {roll.modifier !== 0 && <Die data-modifier>{formatModifier(roll.modifier)}</Die>}
    </>
  );
}

function Die({ children, ...props }: ComponentProps<"span">) {
  return (
    <span
      className="py-0.5 px-1 border border-line rounded-sm data-kept:font-bold data-kept:text-text data-kept:border-line-strong data-modifier:px-0.5 data-modifier:border-0"
      {...props}
    >
      {children}
    </span>
  );
}
