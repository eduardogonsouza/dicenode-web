import {
  IconDice5,
  IconFlag,
  IconPlayerTrackNext,
  IconPlayerTrackPrev,
  IconSortDescending,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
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
import { MAX_INITIATIVE_SCORE, MAX_INITIATIVE_COMBATANTS } from "@/utils/tabletop/model/limits";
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
  const list = useRef<HTMLOListElement>(null);
  const active = combatants[currentTurnIndex];
  const full = combatants.length >= MAX_INITIATIVE_COMBATANTS;

  useEffect(() => {
    const container = list.current;
    const row = container?.children[currentTurnIndex];
    if (!container || !(row instanceof HTMLElement)) return;
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    if (top < container.scrollTop) container.scrollTop = top;
    else if (bottom > container.scrollTop + container.clientHeight) {
      container.scrollTop = bottom - container.clientHeight;
    }
  }, [currentTurnIndex, active?.id]);

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (full) return;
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
      <div className={styles.initiativeBody}>
        {active && (
          <div className={styles.turnControls}>
            <IconButton
              label="Voltar turno"
              disabled={currentTurnIndex === 0 && round === 1}
              onClick={() => edit((document) => advanceCombat(document, -1))}
            >
              <IconPlayerTrackPrev aria-hidden="true" />
            </IconButton>
            <button
              className={styles.panelInk}
              type="button"
              onClick={() => edit((document) => advanceCombat(document, 1))}
            >
              Próximo turno
              <IconPlayerTrackNext aria-hidden="true" />
            </button>
          </div>
        )}
        {combatants.length === 0 ? (
          <p className={sheet.sheetMuted}>
            Ninguém na ordem de ação ainda. Selecione tokens e use “Pôr na ordem de ação” na ficha.
          </p>
        ) : (
          <ol ref={list} className={styles.initiativeList} aria-label="Participantes">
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
                  min={-MAX_INITIATIVE_SCORE}
                  max={MAX_INITIATIVE_SCORE}
                  value={combatant.score}
                  onCommit={(score) => change((state) => setScore(state, combatant.id, score))}
                />
                <span title={combatant.name} className={styles.panelCombatantName}>
                  {combatant.name}
                </span>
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
          <>
            <div className={styles.initiativeTools}>
              <TextButton
                onClick={() =>
                  setMarked(
                    markedCount === combatants.length
                      ? new Set()
                      : new Set(combatants.map((entry) => entry.id)),
                  )
                }
              >
                {markedCount === combatants.length ? "Desmarcar todos" : "Marcar todos"}
              </TextButton>
              <TextButton onClick={() => change(sortByScore)}>
                <IconSortDescending aria-hidden="true" />
                Ordenar
              </TextButton>
            </div>
            <div className={styles.initiativeForm}>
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
                className={styles.panelInk}
                data-tone="secondary"
                disabled={markedCount === 0 || !expression}
                onClick={rollMarked}
              >
                <IconDice5 aria-hidden="true" />
                {markedCount > 0 ? `Rolar ${markedCount}` : "Rolar"}
              </button>
            </div>
            {!expression && (
              <p role="alert" className={sheet.sheetError}>
                Dado inválido. Use 1d20 ou 1d20+2.
              </p>
            )}
          </>
        )}
        <form className={styles.initiativeForm} onSubmit={add}>
          <input
            name="combatant"
            className={inputClass}
            aria-label="Nome de quem entra na ordem"
            disabled={full}
            placeholder={full ? "Lista cheia" : "Nome"}
            maxLength={60}
          />
          <button type="submit" disabled={full} data-tone="secondary" className={styles.panelInk}>
            Adicionar
          </button>
        </form>
        {combatants.length > 0 && (
          <div className={styles.initiativeEnd}>
            <TextButton
              onClick={() => {
                change(endCombat);
                setMarked(new Set());
              }}
            >
              <IconFlag aria-hidden="true" />
              Encerrar combate
            </TextButton>
          </div>
        )}
      </div>
    </Card>
  );
}
