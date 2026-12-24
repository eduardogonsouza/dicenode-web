import { useSortable } from "@dnd-kit/react/sortable";
import {
  IconDice5,
  IconGripVertical,
  IconPlayerTrackNext,
  IconPlayerTrackPrev,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Card } from "@/components/Card";
import {
  addCombatants,
  advanceCombat,
  endCombat,
  moveCombatant,
  removeCombatant,
  rollScores,
  setScore,
  sortByScore,
  updateInitiative,
} from "@/utils/tabletop/model/initiative";
import { parseTypedDice, rollDice } from "@/utils/dice/dice";
import { plural } from "@/utils/format";
import { MAX_INITIATIVE_SCORE, MAX_INITIATIVE_COMBATANTS } from "@/utils/tabletop/model/limits";
import type { Combatant, InitiativeState, TokenEntity } from "@/types/tabletop";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import { OptionsMenu } from "@/components/OptionsMenu";
import { PanelButton } from "@/components/PanelButton";
import { NumberField } from "@/components/NumberField";
import { IconButton } from "@/components/IconButton";
import { TextButton } from "@/components/TextButton";
import { PanelNote, PanelError } from "@/components/PanelText";
import { PaperInput } from "@/components/PaperControls";
import { SortableArea } from "@/components/SortableArea";

type Change = (update: (state: InitiativeState) => InitiativeState) => void;

interface InitiativePanelProps {
  initiative: InitiativeState;
  edit: EditDocument;
  poolOf: (tokenId: string) => TokenEntity["hp"];
  onFocusToken: (tokenId: string) => void;
}

interface TurnRowProps {
  combatant: Combatant;
  index: number;
  acting: boolean;
  pool: TokenEntity["hp"];
  onMove: (to: number) => void;
  onFocusToken: (tokenId: string) => void;
}

const DEFAULT_DICE = "1d20";
const MOVE_KEYS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 };

function TurnRow({ combatant, index, acting, pool, onMove, onFocusToken }: TurnRowProps) {
  const { ref, handleRef, isDragging } = useSortable({ id: combatant.id, index });
  const { name, score, tokenId } = combatant;
  const moveWithKeys = (event: KeyboardEvent) => {
    const step = MOVE_KEYS[event.key];
    if (event.altKey && step) {
      event.preventDefault();
      event.stopPropagation();
      onMove(index + step);
    }
  };
  const content = (
    <>
      <span className="grid flex-1 min-w-0 gap-[5px]">
        <span
          title={name}
          className="truncate [font:600_var(--text-md)/1.3_var(--font-sans)] text-text"
        >
          {name}
        </span>
        {pool && pool.max > 0 && (
          <span
            className="block h-1.5 overflow-hidden bg-bg border border-line-strong rounded-full"
            aria-hidden="true"
          >
            <span
              className="block h-full bg-text"
              style={{ width: `${Math.max(0, Math.min(100, (pool.current / pool.max) * 100))}%` }}
            />
          </span>
        )}
      </span>
      {pool && (
        <span className="flex-none text-[length:var(--text-xs)] text-muted tabular-nums">
          {pool.current} PV
        </span>
      )}
    </>
  );
  return (
    <li
      ref={ref}
      className="flex items-center gap-1 min-h-11 pr-2 border border-line rounded-md bg-bg aria-[current=step]:bg-brand-soft aria-[current=step]:border-brand data-dragging:relative data-dragging:z-1 data-dragging:bg-raised data-dragging:shadow-md"
      aria-current={acting ? "step" : undefined}
      data-dragging={isDragging || undefined}
    >
      <button
        ref={handleRef}
        type="button"
        className="grid flex-none place-items-center self-stretch w-8 pointer-coarse:w-11 p-0 text-muted bg-transparent border-0 rounded-sm cursor-grab touch-none hover:text-text focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px] in-data-dragging:cursor-grabbing [&_svg]:size-[18px]"
        aria-label={`Mover ${name}`}
        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
        onKeyDown={moveWithKeys}
      >
        <IconGripVertical aria-hidden="true" stroke={1.6} />
      </button>
      <strong className="flex-none min-w-7 text-center [font-family:var(--font-stencil)] text-[length:var(--text-lg)] font-normal tabular-nums">
        {score}
      </strong>
      {tokenId ? (
        <button
          type="button"
          className="flex flex-1 items-center gap-2 min-w-0 self-stretch py-1.5 px-1 text-left bg-transparent border-0 rounded-sm cursor-pointer hover:underline focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]"
          aria-label={`Ir até ${name}`}
          onClick={() => onFocusToken(tokenId)}
          onKeyDown={moveWithKeys}
        >
          {content}
        </button>
      ) : (
        <span className="flex flex-1 items-center gap-2 min-w-0 py-1.5 px-1">{content}</span>
      )}
    </li>
  );
}

function EditRow({
  combatant,
  marked,
  onMark,
  change,
}: {
  combatant: Combatant;
  marked: boolean;
  onMark: (checked: boolean) => void;
  change: Change;
}) {
  return (
    <li className="grid grid-cols-[24px_52px_minmax(0,1fr)_32px] items-center gap-1.5 px-1 py-[5px] rounded-md bg-raised pointer-coarse:grid-cols-[30px_50px_minmax(0,1fr)_40px] pointer-coarse:gap-1 pointer-coarse:[&>button]:w-10 [&_input[type=text]]:w-full [&_input[type=text]]:min-w-0 [&_input[type=text]]:h-8 [&_input[type=text]]:px-0.5 [&_input[type=text]]:tabular-nums [&_input[type=text]]:text-center [&_input[type=text]]:bg-bg [&_input[type=text]]:border [&_input[type=text]]:border-line-strong">
      <input
        className="justify-self-center size-5 m-0 accent-brand cursor-pointer"
        type="checkbox"
        aria-label={`Marcar ${combatant.name} para rolar`}
        checked={marked}
        onChange={(event) => onMark(event.currentTarget.checked)}
      />
      <NumberField
        aria-label={`Iniciativa de ${combatant.name}`}
        min={-MAX_INITIATIVE_SCORE}
        max={MAX_INITIATIVE_SCORE}
        value={combatant.score}
        onCommit={(score) => change((state) => setScore(state, combatant.id, score))}
      />
      <span title={combatant.name} className="truncate text-[length:var(--text-sm)]">
        {combatant.name}
      </span>
      <IconButton
        label={`Tirar ${combatant.name} da ordem de ação`}
        onClick={() => change((state) => removeCombatant(state, combatant.id))}
      >
        <IconX aria-hidden="true" />
      </IconButton>
    </li>
  );
}

function InitiativeEditor({
  initiative,
  change,
  onDone,
}: {
  initiative: InitiativeState;
  change: Change;
  onDone: () => void;
}) {
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const [dice, setDice] = useState(DEFAULT_DICE);
  const { combatants } = initiative;
  const { expression } = parseTypedDice(dice);
  const markedCount = combatants.filter((combatant) => marked.has(combatant.id)).length;
  const allMarked = markedCount === combatants.length;
  const full = combatants.length >= MAX_INITIATIVE_COMBATANTS;

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("combatant");
    if (!full && field instanceof HTMLInputElement && field.value.trim()) {
      const name = field.value;
      field.value = "";
      change((state) => addCombatants(state, [{ name }]));
    }
  };
  const mark = (combatantId: string, checked: boolean) =>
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
    <>
      <label className="flex items-center gap-2 min-h-11">
        <input
          type="checkbox"
          checked={initiative.announceHiddenTurns ?? false}
          onChange={(event) => {
            const announceHiddenTurns = event.currentTarget.checked;
            change((state) => ({ ...state, announceHiddenTurns }));
          }}
        />
        Indicar turno oculto aos jogadores
      </label>
      {combatants.length === 0 ? (
        <PanelNote>
          Ninguém na ordem de ação ainda. Escreva um nome abaixo, ou clique num token no mapa e
          escolha “Pôr na ordem de ação” no menu do cartão.
        </PanelNote>
      ) : (
        <>
          <ol
            className="grid gap-1 m-0 p-0 list-none max-h-[min(32dvh,300px)] overflow-y-auto [scrollbar-width:thin]"
            aria-label="Participantes"
          >
            {combatants.map((combatant) => (
              <EditRow
                key={combatant.id}
                combatant={combatant}
                marked={marked.has(combatant.id)}
                onMark={(checked) => mark(combatant.id, checked)}
                change={change}
              />
            ))}
          </ol>
          <TextButton
            className="justify-self-start"
            onClick={() =>
              setMarked(allMarked ? new Set() : new Set(combatants.map((entry) => entry.id)))
            }
          >
            {allMarked ? "Desmarcar todos" : "Marcar todos"}
          </TextButton>
          <div className="grid grid-cols-[minmax(0,1fr)_100px] items-center gap-2 [&>input]:min-w-0 [&>input]:w-full [&>input]:h-9">
            <PaperInput
              aria-label="Dado para rolar a iniciativa"
              aria-invalid={expression ? undefined : true}
              value={dice}
              maxLength={12}
              onChange={(event) => setDice(event.currentTarget.value)}
            />
            <PanelButton
              secondary
              tall
              type="button"
              disabled={markedCount === 0 || !expression}
              onClick={rollMarked}
            >
              <IconDice5 aria-hidden="true" />
              {markedCount > 0
                ? `Rolar para ${plural(markedCount, "marcado", "marcados")}`
                : "Rolar"}
            </PanelButton>
          </div>
          {!expression && (
            <PanelError role="alert">
              Não entendi o dado. Escreva algo como 1d20 ou 1d20+2.
            </PanelError>
          )}
        </>
      )}
      <form
        className="grid grid-cols-[minmax(0,1fr)_100px] items-center gap-2 [&>input]:min-w-0 [&>input]:w-full [&>input]:h-9"
        onSubmit={add}
      >
        <PaperInput
          name="combatant"
          aria-label="Nome de quem entra na ordem"
          disabled={full}
          placeholder="Nome"
          maxLength={60}
        />
        <PanelButton secondary tall type="submit" disabled={full}>
          Adicionar
        </PanelButton>
      </form>
      {full && (
        <PanelNote role="status">
          Limite de {MAX_INITIATIVE_COMBATANTS} na ordem. Tire alguém para adicionar outro.
        </PanelNote>
      )}
      {combatants.length > 0 && (
        <PanelButton tall type="button" onClick={onDone}>
          Concluir edição
        </PanelButton>
      )}
    </>
  );
}

export function InitiativePanel({ initiative, edit, poolOf, onFocusToken }: InitiativePanelProps) {
  const change: Change = (update) => edit((document) => updateInitiative(document, update));
  const { combatants, round, currentTurnIndex } = initiative;
  const [editing, setEditing] = useState(combatants.length === 0);
  const [moveNotice, setMoveNotice] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const active = combatants[currentTurnIndex];
  const next = combatants[(currentTurnIndex + 1) % combatants.length];
  const managing = editing || !active;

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

  const move = (combatant: Combatant | undefined, to: number) => {
    if (combatant && to >= 0 && to < combatants.length) {
      change((state) => moveCombatant(state, combatant.id, to));
      setMoveNotice(`${combatant.name} agora é ${to + 1} de ${combatants.length}.`);
    }
  };

  return (
    <Card
      ruled
      label="Ordem de ação"
      meta={
        <span className="flex items-center gap-2">
          <span>
            Rodada <span className="[font:400_var(--text-lg)/1_var(--font-stencil)]">{round}</span>
          </span>
          {combatants.length > 0 && (
            <OptionsMenu
              square
              label="Opções da ordem de ação"
              options={[
                {
                  label: managing ? "Concluir edição" : "Editar participantes",
                  onSelect: () => setEditing(!managing),
                },
                { label: "Ordenar do maior ao menor", onSelect: () => change(sortByScore) },
                {
                  label: "Encerrar combate",
                  danger: true,
                  onSelect: () => {
                    setEditing(true);
                    change(endCombat);
                  },
                },
              ]}
            />
          )}
        </span>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2 pointer-coarse:[&_button]:min-h-11 pointer-coarse:[&_input:not([type=checkbox])]:min-h-11">
        {managing ? (
          <InitiativeEditor
            initiative={initiative}
            change={change}
            onDone={() => setEditing(false)}
          />
        ) : (
          <>
            <SortableArea onMove={(from, to) => move(combatants[from], to)}>
              <ol
                ref={list}
                className="relative grid gap-1 m-0 p-0 list-none max-h-[min(48dvh,440px)] overflow-y-auto [scrollbar-width:thin]"
                aria-label="Participantes"
              >
                {combatants.map((combatant, index) => (
                  <TurnRow
                    key={combatant.id}
                    combatant={combatant}
                    index={index}
                    acting={index === currentTurnIndex}
                    pool={combatant.tokenId ? poolOf(combatant.tokenId) : undefined}
                    onMove={(to) => move(combatant, to)}
                    onFocusToken={onFocusToken}
                  />
                ))}
              </ol>
            </SortableArea>
            <p className="sr-only" role="status">
              {moveNotice}
            </p>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 [&>button:first-child]:w-10 [&>button:first-child]:h-9">
              <IconButton
                label="Voltar turno"
                disabled={currentTurnIndex === 0 && round === 1}
                onClick={() => edit((document) => advanceCombat(document, -1))}
              >
                <IconPlayerTrackPrev aria-hidden="true" />
              </IconButton>
              <PanelButton
                tall
                type="button"
                onClick={() => edit((document) => advanceCombat(document, 1))}
              >
                <span className="min-w-0 truncate">Passar para {next?.name}</span>
                <IconPlayerTrackNext aria-hidden="true" />
              </PanelButton>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
