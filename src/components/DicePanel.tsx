import { IconTargetArrow } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { textButtonClass } from "@/components/TextButton";
import {
  DICE_TYPES,
  DIE_SIDES,
  formatExpression,
  formatModifier,
  MAX_ROLLS,
  MAX_WRITTEN_DICE,
  parseTypedDice,
} from "@/utils/dice/dice";
import type { DieType, RollMode, RollRequest, RollResult } from "@/types/dice";
import { Choice, PaperInput } from "@/components/PaperControls";
import { PanelButton } from "@/components/PanelButton";
import { PanelNote, PanelError } from "@/components/PanelText";

interface DicePanelProps {
  rolls: RollResult[];
  campaignId: string | null;
  onRoll: (request: RollRequest) => void;
  onApply: (roll: RollResult) => void;
}

type DicePool = Partial<Record<DieType, number>>;

const MODES = [
  { value: "sum", label: "Somar tudo" },
  { value: "keep-highest", label: "Só o maior" },
] as const;

function describe(roll: RollResult) {
  const modifier = roll.modifier === 0 ? "" : ` ${formatModifier(roll.modifier)}`;
  return `${roll.label ?? formatExpression(roll)}: ${roll.rolls.join(", ")}${modifier}`;
}

function writePool(pool: DicePool) {
  return DICE_TYPES.filter((die) => pool[die])
    .map((die) => `${pool[die]}${die}`)
    .join(" + ");
}

export function DicePanel({ rolls, campaignId, onRoll, onApply }: DicePanelProps) {
  const [mode, setMode] = useState<RollMode>("sum");
  const [pool, setPool] = useState<DicePool>({});
  const [error, setError] = useState<string | null>(null);
  const [latest] = rolls;
  const pooled = writePool(pool);

  const rollText = (text: string) => {
    const { expression, unread } = parseTypedDice(text);
    if (!expression) {
      const example = `Escreva algo como 2d6+3 ou 2d6+1d8, com até ${MAX_WRITTEN_DICE} dados de cada tipo.`;
      setError(unread ? `Não entendi “${unread}”. ${example}` : example);
      return;
    }
    setError(null);
    onRoll({ ...expression, mode, label: formatExpression(expression) });
  };

  const rollTyped = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("expression");
    rollText(field instanceof HTMLInputElement ? field.value : "");
  };

  return (
    <Card label="Dados" title="Rolar">
      <div className="grid gap-3">
        <div className="grid grid-cols-3 gap-1.5">
          {DICE_TYPES.map((die) => (
            <button
              key={die}
              type="button"
              className="relative h-[58px] last:col-span-full last:h-11 [font:400_var(--text-xl)/1_var(--font-stencil)] text-text bg-raised border border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-hover-raised hover:border-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2"
              aria-label={`Acrescentar ${die}`}
              onClick={() =>
                setPool({ ...pool, [die]: Math.min(MAX_WRITTEN_DICE, (pool[die] ?? 0) + 1) })
              }
            >
              {die}
              {pool[die] && (
                <span className="absolute top-1.5 right-1.5 min-w-5 px-0.5 [font:400_var(--text-sm)/20px_var(--font-stencil)] text-on-brand bg-brand rounded-xs">
                  {pool[die]}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="flex gap-2 *:last:flex-1 *:last:min-w-0">
          <Button tone="ghost" disabled={!pooled} onClick={() => setPool({})}>
            Limpar
          </Button>
          <Button tone="primary" disabled={!pooled} onClick={() => rollText(pooled)}>
            <span className="truncate">Rolar {pooled}</span>
          </Button>
        </div>
        {latest && latest.sides !== DIE_SIDES.d20 && latest.total > 0 && (
          <Button onClick={() => onApply(latest)}>
            <IconTargetArrow aria-hidden="true" />
            Aplicar {latest.total} em alguém
          </Button>
        )}
        <h3 className="m-0 mt-1 [font:700_var(--text-lg)/1.2_var(--font-sans)]">Últimas</h3>
        <p className="sr-only" aria-live="polite">
          {latest && `${describe(latest)}. Total ${latest.total}`}
        </p>
        {latest ? (
          <ol className="m-0 p-0 list-none" aria-label="Últimas rolagens">
            {rolls.map((roll) => (
              <li
                key={roll.id}
                className="flex items-center justify-between gap-2 py-2 border-t border-line [font:400_var(--text-md)/1.35_var(--font-sans)]"
              >
                <span className="min-w-0">{describe(roll)}</span>
                <b className="flex-none whitespace-nowrap [font:400_var(--text-xl)/1_var(--font-stencil)]">
                  {roll.total}
                </b>
              </li>
            ))}
          </ol>
        ) : (
          <PanelNote>As rolagens do mestre não aparecem para os jogadores.</PanelNote>
        )}
        {rolls.length >= MAX_ROLLS && (
          <PanelNote>
            Mostrando as últimas {MAX_ROLLS} rolagens. As mais antigas saíram desta lista.
          </PanelNote>
        )}
        {campaignId && rolls.length > 1 && (
          <Link
            to={`/campanhas/${campaignId}#rolagens`}
            target="_blank"
            className={textButtonClass()}
          >
            Ver o histórico das fichas na campanha
          </Link>
        )}
        <div className="grid gap-2 pt-3 border-t border-line">
          <form className="flex items-center gap-2 [&>input]:flex-1" onSubmit={rollTyped}>
            <PaperInput
              name="expression"
              aria-label="Quais dados rolar"
              aria-invalid={error ? true : undefined}
              onChange={() => setError(null)}
              placeholder="2d6+3"
              autoComplete="off"
            />
            <PanelButton type="submit" secondary>
              Rolar
            </PanelButton>
          </form>
          {error && <PanelError role="alert">{error}</PanelError>}
          <Choice
            label="Como contar vários dados"
            value={mode}
            options={MODES}
            onChange={setMode}
          />
          <PanelNote>
            {mode === "keep-highest"
              ? "Só o maior: vale o dado mais alto, como nos testes de Ordem Paranormal."
              : "Somar tudo: os dados são somados, como no dano."}
          </PanelNote>
        </div>
      </div>
    </Card>
  );
}
