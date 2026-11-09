import type { ReactNode } from "react";
import type { RollResult } from "@/types/dice";
import { formatModifier, keptDice } from "./dice";
import styles from "./RollReadout.module.css";

interface RollReadoutProps {
  roll: RollResult;
  className?: string;
  children?: ReactNode;
}

export function RollReadout({ roll, className, children }: RollReadoutProps) {
  const kept = keptDice(roll);
  const marksKept = kept.includes(false);
  return (
    <div className={className ? `${styles.readout} ${className}` : styles.readout}>
      <p className={styles.result} aria-live="polite">
        {roll.label && <span className={styles.label}>{roll.label}</span>}
        <strong className={styles.total}>{roll.total}</strong>
        <span className={styles.dice}>
          {roll.rolls.map((value, index) => (
            <span
              key={index}
              className={styles.die}
              data-state={marksKept ? (kept[index] ? "kept" : "dropped") : undefined}
            >
              {value}
            </span>
          ))}
          {roll.modifier !== 0 && (
            <span className={styles.modifier}>{formatModifier(roll.modifier)}</span>
          )}
        </span>
      </p>
      {children}
    </div>
  );
}
