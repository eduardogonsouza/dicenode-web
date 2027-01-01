import { IconCheck } from "@tabler/icons-react";

const ROOMY_STEPS = 5;

interface WizardProgressProps {
  steps: readonly string[];
  current: number;
  missing: readonly (string | null)[];
  reachable: (step: number) => boolean;
  onGo: (step: number) => void;
}

export function WizardProgress({ steps, current, missing, reachable, onGo }: WizardProgressProps) {
  return (
    <nav aria-label="Etapas da ficha">
      <ol
        className="group/steps flex gap-1.5 m-0 p-0 list-none"
        data-many={steps.length > ROOMY_STEPS || undefined}
      >
        {steps.map((label, step) => (
          <li key={label} className="flex-1 min-w-0 md:min-w-fit">
            <button
              type="button"
              disabled={!reachable(step)}
              aria-current={step === current ? "step" : undefined}
              className="flex items-center justify-center lg:justify-start md:not-group-data-many/steps:justify-start md:aria-[current=step]:justify-start gap-2 w-full min-h-11 px-3.5 text-muted bg-surface border border-line rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out)] not-aria-[current=step]:enabled:hover:bg-hover data-done:text-text aria-[current=step]:text-text aria-[current=step]:bg-brand-soft aria-[current=step]:border-brand disabled:cursor-default focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
              data-done={!missing[step] || undefined}
              onClick={() => onGo(step)}
            >
              <span
                className="grid place-items-center flex-none [font-family:var(--font-stencil)] text-[length:var(--text-md)] leading-none [&_svg]:size-4"
                aria-hidden="true"
              >
                {missing[step] ? step + 1 : <IconCheck stroke={3} />}
              </span>
              <span className="truncate [font:600_var(--text-md)/1.2_var(--font-sans)] max-md:sr-only max-lg:group-data-many/steps:in-[button:not([aria-current])]:sr-only">
                {label}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
