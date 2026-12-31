import { IconCheck } from "@tabler/icons-react";
import { SystemCover } from "@/components/SystemCover";
import { SYSTEMS, systemOf, type SystemSlug } from "@/utils/systems/systems";

interface SystemChoiceProps {
  value: string;
  onChange: (system: SystemSlug) => void;
}

export function SystemChoice({ value, onChange }: SystemChoiceProps) {
  return (
    <fieldset className="grid gap-1.5 min-w-0 m-0 p-0 border-0">
      <legend className="mb-1.5 p-0 [font:600_var(--text-xs)/1.45_var(--font-sans)] text-text">
        Sistema
      </legend>
      <div className="grid grid-cols-2 gap-2.5">
        {SYSTEMS.map((system) => (
          <label
            key={system.slug}
            className="group/cover relative block aspect-[8/5] md:aspect-[2/1] overflow-hidden bg-surface border border-line-strong rounded-lg cursor-pointer has-checked:border-brand has-checked:shadow-[0_0_0_1px_var(--brand)] has-focus-visible:[outline:2px_solid_var(--brand)] has-focus-visible:outline-offset-3"
          >
            <input
              type="radio"
              name="system"
              value={system.slug}
              checked={system.slug === value}
              onChange={() => onChange(system.slug)}
              className="peer sr-only"
            />
            <SystemCover system={system} />
            <span className="hidden peer-checked:grid place-items-center absolute top-2 right-2 size-6 rounded-full bg-brand text-text">
              <IconCheck className="size-4" aria-hidden="true" />
            </span>
          </label>
        ))}
      </div>
      <p className="m-0 [font:400_var(--text-xs)/1.45_var(--font-sans)] text-muted">
        {systemOf(value)?.summary}. Depois de criada, a campanha não troca de sistema.
      </p>
    </fieldset>
  );
}
