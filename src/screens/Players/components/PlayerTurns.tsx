import { IconChevronDown } from "@tabler/icons-react";
import { useState } from "react";
import type { LiveInitiative } from "@/types/live";

interface PlayerTurnsProps {
  initiative: LiveInitiative;
  mine: boolean;
}

export function PlayerTurns({ initiative, mine }: PlayerTurnsProps) {
  const [expanded, setExpanded] = useState(false);
  const { combatants, currentId, round } = initiative;
  const index = combatants.findIndex((entry) => entry.id === currentId);
  const queue =
    index < 0 ? combatants : [...combatants.slice(index), ...combatants.slice(0, index)];
  const placeLabel = (position: number) => (position > 0 ? "A seguir" : mine ? "Sua vez" : "Agora");
  const hiddenTurn = initiative.announceHiddenTurn ? "Turno oculto" : "Ordem de ação";
  const summary =
    index < 0
      ? hiddenTurn
      : queue
          .slice(0, 2)
          .map((entry, position) => `${placeLabel(position)}, ${entry.name}`)
          .join(". ");

  return (
    <section
      className="absolute z-2 top-[62px] xl:top-3.5 left-1/2 grid w-max max-w-[calc(100%-20px)] xl:max-w-[540px] data-expanded:w-[min(540px,calc(100%-20px))] -translate-x-1/2 overflow-hidden text-text bg-raised border border-line-strong rounded-lg shadow-md data-mine:border-brand"
      data-mine={mine || undefined}
      data-expanded={expanded || undefined}
      aria-label="Ordem de ação"
    >
      <button
        type="button"
        className="flex items-center gap-3 md:gap-3.5 w-full min-w-0 py-2 px-3.5 md:py-[9px] md:px-4.5 text-left bg-transparent border-0 cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-3px] [&_svg]:flex-none [&_svg]:size-[18px] [&_svg]:text-muted aria-expanded:[&_svg]:rotate-180"
        aria-expanded={expanded}
        aria-label={
          expanded ? "Recolher ordem" : `Mostrar ordem completa, rodada ${round}. ${summary}`
        }
        onClick={() => setExpanded(!expanded)}
      >
        <span className="grid flex-none justify-items-center gap-[3px] pr-3.5 border-r border-line-strong">
          <small className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
            Rodada
          </small>
          <b className="[font-family:var(--font-stencil)] text-[length:var(--text-xl)] font-normal leading-none tabular-nums">
            {round}
          </b>
        </span>
        {expanded || index < 0 ? (
          <strong className="flex-1 min-w-0 truncate [font:700_var(--text-lg)/1.3_var(--font-sans)]">
            {index < 0 ? hiddenTurn : "Ordem de ação"}
          </strong>
        ) : (
          queue.slice(0, 2).map((entry, position) => (
            <span
              key={entry.id}
              className="group/turn grid flex-auto gap-0.5 min-w-0"
              data-now={position === 0 || undefined}
            >
              <small className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted group-data-now/turn:text-brand-ink">
                {placeLabel(position)}
              </small>
              <strong className="truncate [font:700_var(--text-control)/1.35_var(--font-sans)] text-muted group-data-now/turn:text-text">
                {entry.name}
              </strong>
            </span>
          ))
        )}
        <IconChevronDown aria-hidden="true" />
      </button>
      {expanded && (
        <ol className="m-0 p-0 list-none max-h-[45dvh] overflow-y-auto overscroll-contain border-t border-line-strong [scrollbar-width:thin]">
          {queue.map((entry, position) => (
            <li
              key={entry.id}
              className="flex items-center gap-3 min-h-11 py-2 px-3 not-first:border-t not-first:border-line aria-[current=step]:bg-brand-soft"
              aria-current={entry.id === currentId ? "step" : undefined}
            >
              <span className="min-w-6 text-center [font-family:var(--font-stencil)] text-[length:var(--text-lg)] tabular-nums text-muted">
                {((Math.max(index, 0) + position) % combatants.length) + 1}
              </span>
              <b className="flex-1 min-w-0 wrap-anywhere [font:600_var(--text-md)/1.3_var(--font-sans)]">
                {entry.name}
              </b>
              {index >= 0 && position < 2 && (
                <small className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
                  {placeLabel(position)}
                </small>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
