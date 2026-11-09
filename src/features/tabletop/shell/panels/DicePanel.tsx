import { useState, type FormEvent } from "react";
import { PaperCard } from "@/components/PaperCard";
import { DICE_TYPES, DIE_SIDES, formatExpression, parseDiceExpression } from "@/features/dice/dice";
import type { RollMode, RollRequest, RollResult } from "@/types/dice";
import { Choice, inputClass } from "@/components/PaperControls";
import styles from "./Panel.module.css";

interface DicePanelProps {
  rolls: RollResult[];
  onRoll: (request: RollRequest) => void;
}

const MODES = [
  { value: "sum", label: "Somar" },
  { value: "keep-highest", label: "Maior" },
] as const;

function describe(roll: RollResult) {
  const modifier =
    roll.modifier === 0
      ? ""
      : roll.modifier > 0
        ? ` +${roll.modifier}`
        : ` −${Math.abs(roll.modifier)}`;
  return `${roll.label ?? formatExpression(roll)}: ${roll.rolls.join(", ")}${modifier}`;
}

export function DicePanel({ rolls, onRoll }: DicePanelProps) {
  const [mode, setMode] = useState<RollMode>("sum");
  const [error, setError] = useState<string | null>(null);
  const [latest] = rolls;

  const rollExpression = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("expression");
    const text = field instanceof HTMLInputElement ? field.value : "";
    const expression = parseDiceExpression(text);
    if (!expression) {
      setError("Escreva algo como 2d6+3 ou 3d20.");
      return;
    }
    setError(null);
    onRoll({ ...expression, mode, label: formatExpression(expression) });
  };

  return (
    <PaperCard label="Dados">
      <div className={styles.body}>
        <div className={styles.dice}>
          {DICE_TYPES.map((die) => (
            <button
              key={die}
              type="button"
              className={styles.die}
              onClick={() => onRoll({ sides: DIE_SIDES[die], mode, label: `1${die}` })}
            >
              {die}
            </button>
          ))}
        </div>
        <form className={styles.inline} onSubmit={rollExpression}>
          <input
            name="expression"
            className={inputClass}
            aria-label="Expressão de dados"
            placeholder="2d6+3"
            autoComplete="off"
          />
          <button type="submit" className={styles.ink}>
            Rolar
          </button>
        </form>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <Choice label="Como contar vários dados" value={mode} options={MODES} onChange={setMode} />
        <p className={styles.hint}>
          {mode === "keep-highest"
            ? "Maior: fica o melhor dado, como nos testes de Ordem Paranormal."
            : "Somar: todos os dados somados, como no dano."}
        </p>
        {latest && (
          <div className={styles.rollTotal} aria-live="polite">
            <strong>{latest.total}</strong>
            <span>{describe(latest)}</span>
          </div>
        )}
        {rolls.length > 1 && (
          <ol className={styles.history} aria-label="Rolagens anteriores">
            {rolls.slice(1).map((roll) => (
              <li key={roll.id}>
                <span>{describe(roll)}</span>
                <b>{roll.total}</b>
              </li>
            ))}
          </ol>
        )}
      </div>
    </PaperCard>
  );
}
