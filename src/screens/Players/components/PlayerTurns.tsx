import type { LiveInitiative } from "@/types/live";
import { useState } from "react";
import { IconChevronUp } from "@tabler/icons-react";
export function PlayerTurns({ initiative }: { initiative: LiveInitiative }) {
  const [expanded, toggle] = useState(false);
  const list = initiative.combatants;
  const index = list.findIndex((x) => x.id === initiative.currentId);
  const queue = index < 0 ? list : [...list.slice(index), ...list.slice(0, index)];
  return (
    <section className="player-order" aria-label="Ordem de ação">
      {expanded && (
        <ol>
          {queue.map((actor, i) => (
            <li
              key={actor.id}
              aria-current={actor.id === initiative.currentId ? "step" : undefined}
            >
              <span>{((Math.max(index, 0) + i) % list.length) + 1}</span>
              <b>{actor.name}</b>
              {index >= 0 && i < 2 && <small>{i ? "A seguir" : "Agora"}</small>}
            </li>
          ))}
        </ol>
      )}
      <button
        aria-expanded={expanded}
        aria-label={
          expanded
            ? "Recolher ordem"
            : `Mostrar ordem completa, rodada ${initiative.round}. ${
                index < 0
                  ? initiative.announceHiddenTurn
                    ? "Turno oculto"
                    : ""
                  : queue
                      .slice(0, 2)
                      .map((actor, i) => (i ? "A seguir, " : "Agora, ") + actor.name)
                      .join(". ")
              }`
        }
        onClick={() => toggle(!expanded)}
      >
        <span>
          Rodada <b>{initiative.round}</b>
        </span>
        {expanded ? (
          <strong>Ordem de ação</strong>
        ) : index < 0 ? (
          <strong>{initiative.announceHiddenTurn ? "Turno oculto" : "Ordem de ação"}</strong>
        ) : (
          queue.slice(0, 2).map((actor, i) => (
            <span key={actor.id}>
              <small>{i ? "A seguir" : "Agora"}</small>
              <strong>{actor.name}</strong>
            </span>
          ))
        )}
        <IconChevronUp size={18} />
      </button>
    </section>
  );
}
