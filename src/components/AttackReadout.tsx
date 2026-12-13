import { motion } from "motion/react";
import type { ReactNode } from "react";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import type { AttackRoll } from "@/types/dice";
import styles from "@/styles/characters.module.scss";

export function AttackReadout({ attack, children }: { attack: AttackRoll; children: ReactNode }) {
  return (
    <motion.div
      className={`${styles.charactersRollDock} ${styles.charactersAttackDock} max-md:px-3`}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={styles.charactersAttackRows}>
        <RollReadout roll={attack.test}>
          {attack.critical && <span className={styles.charactersCritical}>Crítico</span>}
        </RollReadout>
        {attack.damage && (
          <RollReadout roll={attack.damage} className={styles.charactersAttackDamage} />
        )}
      </div>
      {children}
    </motion.div>
  );
}
