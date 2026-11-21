import {
  IconFlag,
  IconPlayerTrackNext,
  IconPlayerTrackPrev,
  IconSortDescending,
  IconX,
} from "@tabler/icons-react";
import type { FormEvent } from "react";
import { PaperCard } from "@/components/PaperCard";
import {
  addCombatants,
  advanceTurn,
  endCombat,
  removeCombatant,
  setScore,
  sortByScore,
  updateInitiative,
} from "@/utils/tabletop/model/initiative";
import type { InitiativeState } from "@/types/tabletop";
import { inputClass } from "@/components/PaperControls";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import styles from "@/styles/tabletop.module.scss";
import { NumberField } from "@/components/NumberField";
import { IconButton } from "@/components/IconButton";
import { TextButton } from "@/components/TextButton";
import sheet from "@/styles/components.module.scss";

interface InitiativePanelProps {
  initiative: InitiativeState;
  edit: EditDocument;
}

export function InitiativePanel({ initiative, edit }: InitiativePanelProps) {
  const change = (update: (state: InitiativeState) => InitiativeState) =>
    edit((document) => updateInitiative(document, update));
  const { combatants, round, currentTurnIndex } = initiative;

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("combatant");
    if (field instanceof HTMLInputElement && field.value.trim()) {
      const name = field.value;
      field.value = "";
      change((state) => addCombatants(state, [{ name }]));
    }
  };

  return (
    <PaperCard
      ruled
      label="Ordem de ação"
      meta={
        <>
          Rodada <span className={styles.panelRound}>{round}</span>
        </>
      }
    >
      <div className={styles.panelBody}>
        {combatants.length === 0 ? (
          <p className={sheet.sheetMuted}>
            Ninguém na ordem de ação ainda. Selecione tokens e use “Pôr na iniciativa” na ficha.
          </p>
        ) : (
          <ol className={styles.panelCombatants}>
            {combatants.map((combatant, index) => (
              <li
                key={combatant.id}
                className={styles.panelCombatant}
                aria-current={index === currentTurnIndex ? "step" : undefined}
              >
                <NumberField
                  aria-label={`Iniciativa de ${combatant.name}`}
                  value={combatant.score}
                  onCommit={(score) => change((state) => setScore(state, combatant.id, score))}
                />
                <span className={styles.panelCombatantName}>{combatant.name}</span>
                <IconButton
                  label={`Tirar ${combatant.name} da ordem`}
                  onClick={() => change((state) => removeCombatant(state, combatant.id))}
                >
                  <IconX aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ol>
        )}
        <form className={styles.panelInline} onSubmit={add}>
          <input
            name="combatant"
            className={inputClass}
            aria-label="Nome de quem entra na ordem"
            placeholder="Nome de quem entra"
            maxLength={60}
          />
          <button type="submit" className={styles.panelInk}>
            Pôr
          </button>
        </form>
        {combatants.length > 0 && (
          <div className={styles.panelActions}>
            <TextButton onClick={() => change((state) => advanceTurn(state, 1))}>
              <IconPlayerTrackNext aria-hidden="true" />
              Próximo turno
            </TextButton>
            <TextButton onClick={() => change((state) => advanceTurn(state, -1))}>
              <IconPlayerTrackPrev aria-hidden="true" />
              Voltar turno
            </TextButton>
            <TextButton onClick={() => change(sortByScore)}>
              <IconSortDescending aria-hidden="true" />
              Ordenar
            </TextButton>
            <TextButton onClick={() => change(endCombat)}>
              <IconFlag aria-hidden="true" />
              Encerrar combate
            </TextButton>
          </div>
        )}
      </div>
    </PaperCard>
  );
}
