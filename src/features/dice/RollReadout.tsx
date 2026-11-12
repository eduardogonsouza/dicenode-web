import type { ReactNode } from "react";
import type { RollResult } from "@/types/dice";
import { formatModifier, keptDice } from "./dice";
import styles from "../live/live.module.scss";

interface RollReadoutProps {
  roll: RollResult;
  className?: string;
  children?: ReactNode;
}

export function RollReadout({ roll, className, children }: RollReadoutProps) {
  const kept = keptDice(roll);
  const marksKept = kept.includes(false);
  return (
    <div
      className={
        className ? `${styles.rollReadoutReadout} ${className}` : styles.rollReadoutReadout
      }
    >
      <p className={styles.rollReadoutResult} aria-live="polite">
        {roll.label && <span className={styles.rollReadoutLabel}>{roll.label}</span>}
        <strong className={styles.rollReadoutTotal}>{roll.total}</strong>
        <span className={styles.rollReadoutDice}>
          {roll.rolls.map((value, index) => (
            <span
              key={index}
              className={styles.rollReadoutDie}
              data-state={marksKept ? (kept[index] ? "kept" : "dropped") : undefined}
            >
              {value}
            </span>
          ))}
          {roll.modifier !== 0 && (
            <span className={styles.rollReadoutModifier}>{formatModifier(roll.modifier)}</span>
          )}
        </span>
      </p>
      {children}
    </div>
  );
}
