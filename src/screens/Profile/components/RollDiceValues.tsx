import { formatModifier, keptDice, rollFromRecord } from "@/utils/dice/dice";
import type { RollRecord } from "@/types/dice";
import styles from "@/styles/characters.module.scss";

export function RollDiceValues({ record }: { record: RollRecord }) {
  const roll = rollFromRecord(record);
  const kept = keptDice(roll);
  const marksKept = kept.includes(false);
  return (
    <>
      {roll.rolls.map((value, index) => (
        <span
          key={index}
          className={styles.rollDie}
          data-kept={(marksKept && kept[index]) || undefined}
        >
          {value}
        </span>
      ))}
      {roll.modifier !== 0 && (
        <span className={styles.rollDie} data-modifier>
          {formatModifier(roll.modifier)}
        </span>
      )}
    </>
  );
}
