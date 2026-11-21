import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { RollResult } from "@/types/dice";
import { formatModifier, keptDice } from "@/utils/dice/dice";
import styles from "@/styles/live.module.scss";

interface RollReadoutProps {
  roll: RollResult;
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

const LANDING = { type: "spring", stiffness: 520, damping: 18 } as const;

export function RollReadout({ roll, className, children }: RollReadoutProps) {
  const kept = keptDice(roll);
  const marksKept = kept.includes(false);
  const id = rollId(roll);
  return (
    <motion.div
      className={
        className ? `${styles.rollReadoutReadout} ${className}` : styles.rollReadoutReadout
      }
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className={styles.rollReadoutResult} aria-live="polite">
        {roll.label && <span className={styles.rollReadoutLabel}>{roll.label}</span>}
        <motion.strong
          key={`total-${id}`}
          className={styles.rollReadoutTotal}
          initial={{ opacity: 0, scale: 1.8, rotate: -10 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ ...LANDING, delay: 0.08 + roll.rolls.length * 0.05 }}
        >
          {roll.total}
        </motion.strong>
        <span className={styles.rollReadoutDice}>
          {roll.rolls.map((value, index) => (
            <motion.span
              key={`${id}-${index}`}
              className={styles.rollReadoutDie}
              data-state={marksKept ? (kept[index] ? "kept" : "dropped") : undefined}
              initial={{ opacity: 0, y: -22, rotate: index % 2 === 0 ? -140 : 140 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ ...LANDING, delay: index * 0.05 }}
            >
              {value}
            </motion.span>
          ))}
          {roll.modifier !== 0 && (
            <span className={styles.rollReadoutModifier}>{formatModifier(roll.modifier)}</span>
          )}
        </span>
      </p>
      {children}
    </motion.div>
  );
}
