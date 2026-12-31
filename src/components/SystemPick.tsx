import { PanelError } from "@/components/PanelText";
import { StepHeader } from "@/components/StepHeader";
import { SystemCover } from "@/components/SystemCover";
import { SYSTEMS, type SystemSlug } from "@/utils/systems/systems";

interface SystemPickProps {
  title: string;
  note: string;
  back: { to: string; label: string };
  pending?: boolean;
  error?: string | null;
  onPick: (system: SystemSlug) => void;
}

export function SystemPick({ title, note, back, pending, error, onPick }: SystemPickProps) {
  return (
    <section aria-label={title}>
      <StepHeader title={title} note={note} back={back} />
      {error && (
        <div className="mb-4">
          <PanelError role="alert">{error}</PanelError>
        </div>
      )}
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-md:gap-2.5 m-0 p-0 list-none">
        {SYSTEMS.map((system) => (
          <li key={system.slug} className="grid">
            <button
              type="button"
              className="group/cover relative block w-full aspect-[3/4] p-0 overflow-hidden bg-surface border border-line-strong rounded-lg cursor-pointer [transition:border-color_var(--duration-state)_var(--ease-out)] enabled:hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-3 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={pending}
              onClick={() => onPick(system.slug)}
            >
              <SystemCover system={system} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
