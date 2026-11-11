import { IconChevronLeft } from "@tabler/icons-react";
import { PaperCard } from "@/components/PaperCard";
import type { InitiativeState } from "@/types/tabletop";
import styles from "./SidePanel.module.css";

interface InitiativeListProps {
  initiative: InitiativeState;
}

export function InitiativeList({ initiative }: InitiativeListProps) {
  const { combatants, round, currentTurnIndex } = initiative;

  return (
    <PaperCard ruled label="Ordem de ação" meta={`Rodada ${round}`}>
      {combatants.length === 0 ? (
        <p className={styles.hint}>Ninguém na ordem de ação ainda.</p>
      ) : (
        <ol className={styles.initiative}>
          {combatants.map((combatant, index) => {
            const current = index === currentTurnIndex;
            const down = combatant.hp !== undefined && combatant.hp.current <= 0;
            return (
              <li
                key={combatant.id}
                aria-current={current ? "step" : undefined}
                data-down={down || undefined}
              >
                <span className={styles.score}>{combatant.score}</span>
                <span className={styles.combatant}>{combatant.name}</span>
                {current && <IconChevronLeft aria-label="vez atual" stroke={2.4} />}
                {down && <span className={styles.out}>fora</span>}
              </li>
            );
          })}
        </ol>
      )}
    </PaperCard>
  );
}
