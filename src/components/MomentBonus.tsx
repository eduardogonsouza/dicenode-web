import { Button } from "@/components/Button";
import { TextButton } from "@/components/TextButton";
import { formatModifier } from "@/utils/dice/dice";

const BAR =
  "flex flex-wrap items-center gap-2 px-3 py-2 bg-surface border border-line rounded-md data-armed:bg-brand-soft data-armed:border-brand";
const TEXT =
  "m-0 mr-auto max-md:w-full md:-order-2 [font:600_var(--text-md)/1.4_var(--font-sans)] text-text";
const RESET = "mx-0 md:-order-1";
const STEPS = [-5, -2, 2, 5] as const;
const MAX_BONUS = 99;

interface MomentBonusProps {
  value: number;
  onChange: (value: number) => void;
}

export function MomentBonus({ value, onChange }: MomentBonusProps) {
  return (
    <div
      className={BAR}
      role="group"
      aria-label="Bônus só no próximo teste"
      data-armed={value !== 0 || undefined}
    >
      <p className={TEXT} aria-live="polite">
        {value === 0 ? "Bônus só no próximo teste" : `${formatModifier(value)} no próximo teste`}
      </p>
      {STEPS.map((step) => (
        <Button
          key={step}
          disabled={Math.abs(value + step) > MAX_BONUS}
          aria-label={`${step > 0 ? "Somar" : "Tirar"} ${Math.abs(step)} no próximo teste`}
          onClick={() => onChange(value + step)}
        >
          {formatModifier(step)}
        </Button>
      ))}
      {value !== 0 && (
        <TextButton className={RESET} onClick={() => onChange(0)}>
          Zerar
        </TextButton>
      )}
    </div>
  );
}
