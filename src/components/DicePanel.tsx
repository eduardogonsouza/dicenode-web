import { useState, type FormEvent } from "react";
import { Card } from "@/components/Card";
import {
  DICE_TYPES,
  DIE_SIDES,
  formatExpression,
  formatModifier,
  parseDiceExpression,
} from "@/utils/dice/dice";
import type { RollMode, RollRequest, RollResult } from "@/types/dice";
import { Choice, inputClass } from "@/components/PaperControls";
import styles from "@/styles/tabletop.module.scss";
import sheet from "@/styles/components.module.scss";

interface DicePanelProps {
  rolls: RollResult[];
  onRoll: (request: RollRequest) => void;
}

const MODES = [
  { value: "sum", label: "Somar" },
  { value: "keep-highest", label: "Maior" },
] as const;

function describe(roll: RollResult) {
  const modifier = roll.modifier === 0 ? "" : ` ${formatModifier(roll.modifier)}`;
  return `${roll.label ?? formatExpression(roll)}: ${roll.rolls.join(", ")}${modifier}`;
}

export function DicePanel({ rolls, onRoll }: DicePanelProps) {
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
    const expression = parseDiceExpression(text);
    if (!expression) {
      setError("Escreva algo como 2d6+3 ou 3d20.");
      return;
    }
    roll({ ...expression, mode, label: formatExpression(expression) });
  };

  return (
    <Card label="Dados">
      <div className={styles.panelBody}>
        <div className={styles.panelDice}>
          {DICE_TYPES.map((die) => (
            <button
              key={die}
              type="button"
              className={styles.panelDie}
              onClick={() => roll({ sides: DIE_SIDES[die], mode, label: `1${die}` })}
            >
              {die}
            </button>
          ))}
        </div>
        <form className={styles.panelInline} onSubmit={rollExpression}>
          <input
            name="expression"
            className={inputClass}
            aria-label="Expressão de dados"
            aria-invalid={error ? true : undefined}
            onChange={() => setError(null)}
            placeholder="2d6+3"
            autoComplete="off"
          />
          <button
            type="submit"
            className={`${styles.panelInk} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
          >
            Rolar
          </button>
        </form>
        {error && (
          <p className={sheet.sheetError} role="alert">
            {error}
          </p>
        )}
        <Choice label="Como contar vários dados" value={mode} options={MODES} onChange={setMode} />
        <p className={sheet.sheetMuted}>
          {mode === "keep-highest"
            ? "Maior: fica o melhor dado, como nos testes de Ordem Paranormal."
            : "Somar: todos os dados somados, como no dano."}
        </p>
        {latest && (
          <div className={styles.panelRollTotal} aria-live="polite">
            <strong>{latest.total}</strong>
            <span>{describe(latest)}</span>
          </div>
        )}
        {rolls.length > 1 && (
          <ol className={styles.panelHistory} aria-label="Rolagens anteriores">
            {rolls.slice(1).map((roll) => (
              <li key={roll.id}>
                <span>{describe(roll)}</span>
                <b>{roll.total}</b>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}
