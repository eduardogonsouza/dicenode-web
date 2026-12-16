import { formatModifier, keptDice, rollFromRecord } from "@/utils/dice/dice";
import type { RollRecord } from "@/types/dice";

const DIE =
  "py-0.5 px-1 border border-line rounded-sm data-kept:font-bold data-kept:text-text data-kept:border-line-strong data-modifier:px-0.5 data-modifier:border-0";

export function RollDiceValues({ record }: { record: RollRecord }) {
  const roll = rollFromRecord(record);
  const kept = keptDice(roll);
  const marksKept = kept.includes(false);
  return (
    <>
      {roll.rolls.map((value, index) => (
        <span
          key={index}
          className={DIE}
          data-kept={(marksKept && kept[index]) || undefined}
        >
          {value}
        </span>
      ))}
      {roll.modifier !== 0 && (
        <span className={DIE} data-modifier>
          {formatModifier(roll.modifier)}
        </span>
      )}
    </>
  );
}
