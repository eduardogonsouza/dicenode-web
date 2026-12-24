import { useState } from "react";
import { Button } from "@/components/Button";
import { TextButton } from "@/components/TextButton";
import { formatModifier } from "@/utils/dice/dice";

const BOX =
  "grid gap-2 p-3 bg-raised border border-line-strong rounded-md data-armed:bg-brand-soft data-armed:border-brand";
const HEAD = "flex items-center justify-between gap-3";
const TITLE = "m-0 [font:700_var(--text-md)/1.4_var(--font-sans)] text-text";
const HINT =
  "m-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-muted in-data-armed:text-text";
const STEP_ROW = "grid grid-cols-4 gap-2";
const STEPS = [-5, -2, 2, 5] as const;
const MAX_BONUS = 99;

interface MomentBonusProps {
  value: number;
  onChange: (value: number) => void;
}

export function MomentBonus({ value, onChange }: MomentBonusProps) {
  const [open, setOpen] = useState(false);
  const armed = value !== 0;
  if (!armed && !open) {
    return (
      <Button className="justify-self-start" aria-expanded={false} onClick={() => setOpen(true)}>
        O mestre deu um bônus?
      </Button>
    );
  }
  const add = (step: number) => {
    setOpen(value + step === 0);
    onChange(value + step);
  };
  const close = () => {
    setOpen(false);
    onChange(0);
  };
  return (
    <div className={BOX} role="group" aria-label="Bônus do mestre" data-armed={armed || undefined}>
      <div className={HEAD}>
        <p className={TITLE} aria-live="polite">
          {armed ? `${formatModifier(value)} no próximo teste` : "Quanto somar ou tirar?"}
        </p>
        <TextButton onClick={close}>{armed ? "Tirar bônus" : "Fechar"}</TextButton>
      </div>
      <p className={HINT}>
        {armed
          ? "Vale uma vez e some sozinho."
          : "O mestre diz o número. Vale para o próximo teste ou ataque."}
      </p>
      <div className={STEP_ROW}>
        {STEPS.map((step) => (
          <Button
            key={step}
            disabled={Math.abs(value + step) > MAX_BONUS}
            aria-label={`${step > 0 ? "Somar" : "Tirar"} ${Math.abs(step)} no próximo teste`}
            onClick={() => add(step)}
          >
            {formatModifier(step)}
          </Button>
        ))}
      </div>
    </div>
  );
}
