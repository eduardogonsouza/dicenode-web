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
import { parseTypedDice, rollDice } from "@/utils/dice/dice";
import { plural } from "@/utils/format";
import { MAX_INITIATIVE_SCORE, MAX_INITIATIVE_COMBATANTS } from "@/utils/tabletop/model/limits";
import type { InitiativeState } from "@/types/tabletop";
import { inputClass } from "@/components/PaperControls";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import {
  PANEL_INK,
  PANEL_INK_SECONDARY,
  PANEL_MUTED,
  PANEL_ERROR,
} from "@/components/panelClasses";
import { NumberField } from "@/components/NumberField";
import { IconButton } from "@/components/IconButton";
import { TextButton } from "@/components/TextButton";
interface InitiativePanelProps {
  initiative: InitiativeState;
  edit: EditDocument;
}
const BODY = [
  "grid grid-cols-[minmax(0,1fr)] gap-2",
  "pointer-coarse:[&_button]:min-h-11 pointer-coarse:[&_input:not([type=checkbox])]:min-h-11",
].join(" ");
const INK_SIZE =
  "inline-flex items-center justify-center gap-1.5 h-9 px-2 whitespace-nowrap [&_svg]:size-4";
const INK = `${PANEL_INK} ${INK_SIZE}`;
const INK_SECONDARY = `${PANEL_INK_SECONDARY} ${INK_SIZE}`;
const TURN_CONTROLS =
  "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 [&>button:first-child]:w-10 [&>button:first-child]:h-9";
const FORM =
  "grid grid-cols-[minmax(0,1fr)_100px] items-center gap-2 [&>input]:min-w-0 [&>input]:w-full [&>input]:h-9";
const TOOLS = "flex flex-wrap items-center justify-between";
const END = `${TOOLS} border-t border-line pt-1.5`;
const LIST = [
  "relative grid gap-1 m-0 p-0 list-none max-h-[min(32dvh,300px)] overflow-y-auto",
  "[scrollbar-width:thin]",
].join(" ");
const COMBATANT = [
  "grid grid-cols-[24px_52px_minmax(0,1fr)_32px] items-center gap-1.5 px-1 py-[5px] rounded-md bg-raised",
  "aria-[current=step]:bg-brand-soft aria-[current=step]:shadow-[inset_0_0_0_1px_var(--brand)] aria-[current=step]:font-bold",
  "pointer-coarse:grid-cols-[30px_50px_minmax(0,1fr)_40px] pointer-coarse:gap-1 pointer-coarse:[&>button]:w-10",
  "[&_input[type=text]]:w-full [&_input[type=text]]:min-w-0 [&_input[type=text]]:h-8 [&_input[type=text]]:px-0.5",
  "[&_input[type=text]]:tabular-nums [&_input[type=text]]:text-center [&_input[type=text]]:bg-bg",
  "[&_input[type=text]]:border [&_input[type=text]]:border-line-strong",
].join(" ");
const CHECKBOX = "justify-self-center size-5 m-0 accent-brand cursor-pointer";
const COMBATANT_NAME =
  "overflow-hidden font-sans text-[length:var(--text-sm)] text-ellipsis whitespace-nowrap";
const ROUND = "[font:400_var(--text-lg)/1_var(--font-stencil)]";
const DEFAULT_DICE = "1d20";
export function InitiativePanel({ initiative, edit }: InitiativePanelProps) {
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const [dice, setDice] = useState(DEFAULT_DICE);
  const change = (update: (state: InitiativeState) => InitiativeState) =>
    edit((document) => updateInitiative(document, update));
  const { combatants, round, currentTurnIndex } = initiative;
  const markedCount = combatants.filter((combatant) => marked.has(combatant.id)).length;
  const { expression } = parseTypedDice(dice);
  const list = useRef<HTMLOListElement>(null);
  const [manage, setManage] = useState(combatants.length === 0);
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
      change((state) =>
        addCombatants(state, [
          {
            name,
          },
        ]),
      );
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
          Rodada <span className={ROUND}>{round}</span>
        </>
      }
    >
      <div className={BODY} data-play={manage || !active ? undefined : "true"}>
        {
          <button className="compare-action battle-edit" onClick={() => setManage(!manage)}>
            {manage ? "Concluir edição" : "Editar participantes"}
          </button>
        }
        {manage && (
          <label className="flex items-center gap-2 min-h-11">
            <input
              type="checkbox"
              checked={initiative.announceHiddenTurns ?? false}
              onChange={(e) => {
                const announceHiddenTurns = e.currentTarget.checked;
                change((state) => ({ ...state, announceHiddenTurns }));
              }}
            />
            Indicar turno oculto aos jogadores
          </label>
        )}
        {active && !manage && (
          <div className="ux ux-battle">
            <small>Vez de</small>
            <h2>{active.name}</h2>
          </div>
        )}
        {active && !manage && (
          <div className={TURN_CONTROLS} data-advance={true}>
            <IconButton
              label="Voltar turno"
              disabled={currentTurnIndex === 0 && round === 1}
              onClick={() => edit((document) => advanceCombat(document, -1))}
            >
              <IconPlayerTrackPrev aria-hidden="true" />
            </IconButton>
            <button
              className={INK}
              type="button"
              onClick={() => edit((document) => advanceCombat(document, 1))}
            >
              {"Passar para " + combatants[(currentTurnIndex + 1) % combatants.length]?.name}
              <IconPlayerTrackNext aria-hidden="true" />
            </button>
          </div>
        )}
        {combatants.length === 0 ? (
          <p className={PANEL_MUTED}>
            Ninguém na ordem de ação ainda. Clique num token no mapa e use “Pôr na ordem de ação” na
            ficha.
          </p>
        ) : (
          <ol ref={list} className={LIST} aria-label="Participantes">
            {combatants.map((combatant, index) => (
              <li
                key={combatant.id}
                className={COMBATANT}
                aria-current={index === currentTurnIndex ? "step" : undefined}
              >
                <input
                  className={CHECKBOX}
                  type="checkbox"
                  aria-label={`Marcar ${combatant.name} para rolar`}
                  checked={marked.has(combatant.id)}
                  onChange={(event) => toggleMark(combatant.id, event.currentTarget.checked)}
                />
                {!manage ? (
                  <strong>{combatant.score}</strong>
                ) : (
                  <NumberField
                    aria-label={`Iniciativa de ${combatant.name}`}
                    min={-MAX_INITIATIVE_SCORE}
                    max={MAX_INITIATIVE_SCORE}
                    value={combatant.score}
                    onCommit={(score) => change((state) => setScore(state, combatant.id, score))}
                  />
                )}
                <span title={combatant.name} className={COMBATANT_NAME}>
                  {combatant.name}
                </span>
                <IconButton
                  label={`Tirar ${combatant.name} da ordem de ação`}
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
            <div className={TOOLS}>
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
                Ordenar do maior ao menor
              </TextButton>
            </div>
            <div className={FORM}>
              <input
                className={inputClass}
                aria-label="Dado para rolar a iniciativa"
                aria-invalid={expression ? undefined : true}
                value={dice}
                maxLength={12}
                onChange={(event) => setDice(event.currentTarget.value)}
              />
              <button
                type="button"
                className={INK_SECONDARY}
                disabled={markedCount === 0 || !expression}
                onClick={rollMarked}
              >
                <IconDice5 aria-hidden="true" />
                {markedCount > 0
                  ? `Rolar para ${plural(markedCount, "marcado", "marcados")}`
                  : "Rolar"}
              </button>
            </div>
            {!expression && (
              <p role="alert" className={PANEL_ERROR}>
                Não entendi o dado. Escreva algo como 1d20 ou 1d20+2.
              </p>
            )}
          </>
        )}
        <form className={FORM} onSubmit={add}>
          <input
            name="combatant"
            className={inputClass}
            aria-label="Nome de quem entra na ordem"
            disabled={full}
            placeholder="Nome"
            maxLength={60}
          />
          <button type="submit" disabled={full} className={INK_SECONDARY}>
            Adicionar
          </button>
        </form>
        {full && (
          <p className={PANEL_MUTED} role="status">
            Limite de {MAX_INITIATIVE_COMBATANTS} na ordem. Tire alguém para adicionar outro.
          </p>
        )}
        {combatants.length > 0 && (
          <div className={END} data-end="">
            <TextButton
              onClick={() => {
                setManage(true);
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
