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
  parseTypedDice,
} from "@/utils/dice/dice";
import type { RollMode, RollRequest, RollResult } from "@/types/dice";
import { Choice, inputClass } from "@/components/PaperControls";
import {
  PANEL_BODY,
  PANEL_INK,
  PANEL_INK_SIZE,
  PANEL_INLINE,
  PANEL_MUTED,
  PANEL_ERROR,
} from "@/components/panelClasses";

interface DicePanelProps {
  rolls: RollResult[];
  campaignId: string | null;
  onRoll: (request: RollRequest) => void;
  onApply: (roll: RollResult) => void;
}

const DICE_GRID = "grid grid-cols-4 gap-1";

const DIE = [
  "h-[34px] pointer-coarse:h-11 [font:400_var(--text-md)/1_var(--font-stencil)] text-text bg-bg border border-line-strong rounded-sm",
  "hover:bg-[#000] hover:border-muted",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2",
].join(" ");

const ROLL_BUTTON = [
  PANEL_INK,
  PANEL_INK_SIZE,
  "pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']",
].join(" ");

const ROLL_TOTAL = "flex items-baseline gap-2.5 py-1.5";

const ROLL_TOTAL_VALUE = "[font:400_var(--text-roll)/1_var(--font-stencil)]";

const ROLL_TOTAL_TEXT = "[font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted";

const HISTORY = "m-0 p-0 list-none [font:400_var(--text-xs)/24px_var(--font-sans)]";

const HISTORY_ROW = "flex justify-between gap-2 border-b border-line";

const HISTORY_TOTAL = "[font:400_var(--text-md)/24px_var(--font-stencil)]";

const MODES = [
  { value: "sum", label: "Somar tudo" },
  { value: "keep-highest", label: "Só o maior" },
] as const;

function describe(roll: RollResult) {
  const modifier = roll.modifier === 0 ? "" : ` ${formatModifier(roll.modifier)}`;
  return `${roll.label ?? formatExpression(roll)}: ${roll.rolls.join(", ")}${modifier}`;
}

export function DicePanel({ rolls, campaignId, onRoll, onApply }: DicePanelProps) {
  const [mode, setMode] = useState<RollMode>("sum");
  const [error, setError] = useState<string | null>(null);
  const [latest] = rolls;

  const roll = (request: RollRequest) => {
    setError(null);
    onRoll(request);
  };

  const rollExpression = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("expression");
    const text = field instanceof HTMLInputElement ? field.value : "";
    const { expression, unread } = parseTypedDice(text);
    if (!expression) {
      const example = "Escreva algo como 2d6+3 ou 2d6+1d8, com até 20 dados de cada tipo.";
      setError(unread ? `Não entendi “${unread}”. ${example}` : example);
      return;
    }
    roll({ ...expression, mode, label: formatExpression(expression) });
  };

  return (
    <Card label="Dados">
      <div className={PANEL_BODY}>
        <div className={DICE_GRID}>
          {DICE_TYPES.map((die) => (
            <button
              key={die}
              type="button"
              className={DIE}
              onClick={() => roll({ sides: DIE_SIDES[die], mode, label: `1${die}` })}
            >
              {die}
            </button>
          ))}
        </div>
        <form className={PANEL_INLINE} onSubmit={rollExpression}>
          <input
            name="expression"
            className={inputClass}
            aria-label="Quais dados rolar"
            aria-invalid={error ? true : undefined}
            onChange={() => setError(null)}
            placeholder="2d6+3"
            autoComplete="off"
          />
          <button type="submit" className={ROLL_BUTTON}>
            Rolar
          </button>
        </form>
        {error && (
          <p className={PANEL_ERROR} role="alert">
            {error}
          </p>
        )}
        <Choice label="Como contar vários dados" value={mode} options={MODES} onChange={setMode} />
        <p className={PANEL_MUTED}>
          {mode === "keep-highest"
            ? "Só o maior: vale o dado mais alto, como nos testes de Ordem Paranormal."
            : "Somar tudo: os dados são somados, como no dano."}
        </p>
        {latest && (
          <div className={ROLL_TOTAL} aria-live="polite">
            <strong className={ROLL_TOTAL_VALUE}>{latest.total}</strong>
            <span className={ROLL_TOTAL_TEXT}>{describe(latest)}</span>
          </div>
        )}
        {latest && latest.sides !== DIE_SIDES.d20 && latest.total > 0 && (
          <Button onClick={() => onApply(latest)}>
            <IconTargetArrow aria-hidden="true" />
            Aplicar {latest.total} em alguém
          </Button>
        )}
        {rolls.length > 1 && (
          <ol className={HISTORY} aria-label="Rolagens anteriores">
            {rolls.slice(1).map((roll) => (
              <li key={roll.id} className={HISTORY_ROW}>
                <span>{describe(roll)}</span>
                <b className={HISTORY_TOTAL}>{roll.total}</b>
              </li>
            ))}
          </ol>
        )}
        {rolls.length >= MAX_ROLLS && (
          <p className={PANEL_MUTED}>
            Mostrando as últimas {MAX_ROLLS} rolagens. As mais antigas saíram desta lista.
          </p>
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
      </div>
    </Card>
  );
}
