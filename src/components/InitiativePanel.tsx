import {
  IconDice5,
  IconFlag,
  IconPlayerTrackNext,
  IconPlayerTrackPrev,
  IconSortDescending,
  IconX,
} from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Card } from "@/components/Card";
import {
  addCombatants,
  advanceCombat,
  endCombat,
  removeCombatant,
  rollScores,
  setScore,
  sortByScore,
  updateInitiative,
} from "@/utils/tabletop/model/initiative";
import { parseDiceExpression, rollDice } from "@/utils/dice/dice";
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

const DEFAULT_DICE = "1d20";

export function InitiativePanel({ initiative, edit }: InitiativePanelProps) {
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const [dice, setDice] = useState(DEFAULT_DICE);
  const change = (update: (state: InitiativeState) => InitiativeState) =>
    edit((document) => updateInitiative(document, update));
  const { combatants, round, currentTurnIndex } = initiative;
  const markedCount = combatants.filter((combatant) => marked.has(combatant.id)).length;
  const expression = parseDiceExpression(dice);

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("combatant");
    if (field instanceof HTMLInputElement && field.value.trim()) {
      const name = field.value;
      field.value = "";
      change((state) => addCombatants(state, [{ name }]));
    }
  };

  const toggleMark = (combatantId: string, checked: boolean) =>
    setMarked((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(combatantId);
      } else {
        next.delete(combatantId);
      }
      return next;
    });

  const rollMarked = () => {
    if (expression) {
      change((state) => rollScores(state, marked, () => rollDice(expression).total));
      setMarked(new Set());
    }
  };

  return (
    <Card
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
            Ninguém na ordem de ação ainda. Selecione tokens e use “Pôr na ordem de ação” na ficha.
          </p>
        ) : (
          <ol className={styles.panelCombatants}>
            {combatants.map((combatant, index) => (
              <li
                key={combatant.id}
                className={styles.panelCombatant}
                aria-current={index === currentTurnIndex ? "step" : undefined}
              >
                <input
                  type="checkbox"
                  aria-label={`Marcar ${combatant.name} para rolar`}
                  checked={marked.has(combatant.id)}
                  onChange={(event) => toggleMark(combatant.id, event.currentTarget.checked)}
                />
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
        {combatants.length > 0 && (
          <div className={styles.panelInline}>
            <input
              className={inputClass}
              aria-label="Dado da iniciativa"
              aria-invalid={expression ? undefined : true}
              value={dice}
              maxLength={12}
              onChange={(event) => setDice(event.currentTarget.value)}
            />
            <button
              type="button"
              className={`${styles.panelInk} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
              disabled={markedCount === 0 || !expression}
              onClick={rollMarked}
            >
              <IconDice5 aria-hidden="true" />
              {markedCount > 0 ? `Rolar ${markedCount}` : "Marque quem rola"}
            </button>
          </div>
        )}
        <form className={styles.panelInline} onSubmit={add}>
          <input
            name="combatant"
            className={inputClass}
            aria-label="Nome de quem entra na ordem"
            placeholder="Nome de quem entra"
            maxLength={60}
          />
          <button
            type="submit"
            className={`${styles.panelInk} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
          >
            Pôr
          </button>
        </form>
        {combatants.length > 0 && (
          <div className={styles.panelActions}>
            <TextButton onClick={() => edit((document) => advanceCombat(document, 1))}>
              <IconPlayerTrackNext aria-hidden="true" />
              Próximo turno
            </TextButton>
            <TextButton onClick={() => edit((document) => advanceCombat(document, -1))}>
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
    </Card>
  );
}
