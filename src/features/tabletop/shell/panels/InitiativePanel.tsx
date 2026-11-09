import { X } from "lucide-react";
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
} from "@/features/tabletop/model/initiative";
import type { InitiativeState } from "@/types/tabletop";
import { ActionLink, inputClass } from "@/components/PaperControls";
import type { EditDocument } from "./types";
import styles from "./Panel.module.css";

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
      label="Ordem de ação"
      meta={
        <>
          Rodada <span className={styles.round}>{round}</span>
        </>
      }
    >
      <div className={styles.body}>
        {combatants.length === 0 ? (
          <p className={styles.hint}>
            Ninguém na ordem de ação ainda. Selecione tokens e use “Pôr na iniciativa” na ficha.
          </p>
        ) : (
          <ol className={styles.combatants}>
            {combatants.map((combatant, index) => (
              <li
                key={combatant.id}
                className={styles.combatant}
                aria-current={index === currentTurnIndex ? "step" : undefined}
              >
                <input
                  key={combatant.score}
                  type="number"
                  aria-label={`Iniciativa de ${combatant.name}`}
                  defaultValue={combatant.score}
                  onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
                  onBlur={(event) => {
                    const score = event.currentTarget.valueAsNumber;
                    if (Number.isFinite(score) && score !== combatant.score) {
                      change((state) => setScore(state, combatant.id, score));
                    }
                  }}
                />
                <span className={styles.combatantName}>{combatant.name}</span>
                <button
                  type="button"
                  className={styles.icon}
                  aria-label={`Tirar ${combatant.name} da ordem`}
                  onClick={() => change((state) => removeCombatant(state, combatant.id))}
                >
                  <X aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        )}
        <form className={styles.inline} onSubmit={add}>
          <input
            name="combatant"
            className={inputClass}
            aria-label="Nome de quem entra na ordem"
            placeholder="Nome de quem entra"
            maxLength={60}
          />
          <button type="submit" className={styles.ink}>
            Pôr
          </button>
        </form>
        {combatants.length > 0 && (
          <div className={styles.actions}>
            <ActionLink onClick={() => change((state) => advanceTurn(state, 1))}>
              Próximo turno
            </ActionLink>
            <ActionLink onClick={() => change((state) => advanceTurn(state, -1))}>
              Voltar turno
            </ActionLink>
            <ActionLink onClick={() => change(sortByScore)}>Ordenar</ActionLink>
            <ActionLink onClick={() => change(endCombat)}>Encerrar combate</ActionLink>
          </div>
        )}
      </div>
    </PaperCard>
  );
}
