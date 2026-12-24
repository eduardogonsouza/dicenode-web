import { IconCheck } from "@tabler/icons-react";
import { WIZARD_STEPS } from "@/utils/characters/wizardSteps";

interface WizardProgressProps {
  current: number;
  missing: readonly (string | null)[];
  reachable: (step: number) => boolean;
  onGo: (step: number) => void;
}

export function WizardProgress({ current, missing, reachable, onGo }: WizardProgressProps) {
  return (
    <nav aria-label="Etapas da ficha">
      <ol className="flex gap-1.5 m-0 p-0 list-none">
        {WIZARD_STEPS.map((label, step) => (
          <li key={label} className="flex-[1_0_44px] lg:min-w-0 lg:basis-0">
            <button
              type="button"
              disabled={!reachable(step)}
              aria-current={step === current ? "step" : undefined}
              className="flex items-center justify-center lg:justify-start gap-2 w-full min-h-11 px-3 text-muted bg-surface border border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out)] not-aria-[current=step]:enabled:hover:bg-hover data-done:text-text aria-[current=step]:text-text aria-[current=step]:bg-brand-soft aria-[current=step]:border-brand disabled:cursor-default disabled:border-line focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
              data-done={!missing[step] || undefined}
              onClick={() => onGo(step)}
            >
              <span
                className="grid place-items-center flex-none [font-family:var(--font-stencil)] text-[length:var(--text-md)] leading-none [&_svg]:size-4"
                aria-hidden="true"
              >
                {missing[step] ? step + 1 : <IconCheck stroke={3} />}
              </span>
              <span className="truncate [font:600_var(--text-md)/1.2_var(--font-sans)] max-lg:not-in-aria-[current=step]:sr-only">
                {label}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
