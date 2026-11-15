import { IconChevronLeft } from "@tabler/icons-react";
import { PaperCard } from "@/components/PaperCard";
import type { InitiativeState } from "@/types/tabletop";
import styles from "@/styles/tabletop.module.scss";
import sheet from "@/styles/components.module.scss";

interface InitiativeListProps {
  initiative: InitiativeState;
}

export function InitiativeList({ initiative }: InitiativeListProps) {
  const { combatants, round, currentTurnIndex } = initiative;

  return (
    <PaperCard ruled label="Ordem de ação" meta={`Rodada ${round}`}>
      {combatants.length === 0 ? (
        <p className={sheet.sheetMuted}>Ninguém na ordem de ação ainda.</p>
      ) : (
        <ol className={styles.sidePanelInitiative}>
          {combatants.map((combatant, index) => {
            const current = index === currentTurnIndex;
            const down = combatant.hp !== undefined && combatant.hp.current <= 0;
            return (
              <li
                key={combatant.id}
                aria-current={current ? "step" : undefined}
                data-down={down || undefined}
              >
                <span className={styles.sidePanelScore}>{combatant.score}</span>
                <span className={styles.sidePanelCombatant}>{combatant.name}</span>
                {current && <IconChevronLeft aria-label="vez atual" stroke={2.4} />}
                {down && <span className={styles.sidePanelOut}>fora</span>}
              </li>
            );
          })}
        </ol>
      )}
    </PaperCard>
  );
}
