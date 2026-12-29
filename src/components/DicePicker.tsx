import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { PanelButton } from "@/components/PanelButton";
import { PanelError, PanelNote } from "@/components/PanelText";
import { Choice, PaperInput } from "@/components/PaperControls";
import { DICE_TYPES, formatExpression, MAX_WRITTEN_DICE, parseTypedDice } from "@/utils/dice/dice";
import type { DieType, RollMode, RollRequest } from "@/types/dice";

interface DicePickerProps {
  busy?: boolean;
  onRoll: (request: RollRequest) => void;
  children?: ReactNode;
}

type DicePool = Partial<Record<DieType, number>>;

const MODES = [
  { value: "sum", label: "Somar tudo" },
  { value: "keep-highest", label: "Só o maior" },
] as const;

function writePool(pool: DicePool) {
  return DICE_TYPES.filter((die) => pool[die])
    .map((die) => `${pool[die]}${die}`)
    .join(" + ");
}

export function DicePicker({ busy = false, onRoll, children }: DicePickerProps) {
  const [mode, setMode] = useState<RollMode>("sum");
  const [pool, setPool] = useState<DicePool>({});
  const [error, setError] = useState<string | null>(null);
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
        <Button tone="primary" disabled={!pooled || busy} onClick={() => rollText(pooled)}>
          <span className="truncate">Rolar {pooled}</span>
        </Button>
      </div>
      {children}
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
          <PanelButton type="submit" secondary disabled={busy}>
            Rolar
          </PanelButton>
        </form>
        {error && <PanelError role="alert">{error}</PanelError>}
        <Choice label="Como contar vários dados" value={mode} options={MODES} onChange={setMode} />
        <PanelNote>
          {mode === "keep-highest"
            ? "Só o maior: vale o dado mais alto, como nos testes de Ordem Paranormal."
            : "Somar tudo: os dados são somados, como no dano."}
        </PanelNote>
      </div>
    </div>
  );
}
