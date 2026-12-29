import { IconChevronLeft } from "@tabler/icons-react";
import { Card } from "@/components/Card";
import type { InitiativeState } from "@/types/tabletop";
import { PanelNote } from "@/components/PanelText";

interface InitiativeListProps {
  initiative: InitiativeState;
}

export function InitiativeList({ initiative }: InitiativeListProps) {
  const { combatants, round, currentTurnIndex } = initiative;

  return (
    <Card ruled label="Ordem de ação" meta={`Rodada ${round}`}>
      {combatants.length === 0 ? (
        <PanelNote>Ninguém na ordem de ação ainda.</PanelNote>
      ) : (
        <ol
          data-side-panel-initiative=""
          className="m-0 p-0 list-none [font:400_var(--text-md)/26px_var(--font-sans)] [&_li]:grid [&_li]:[grid-template-columns:30px_1fr_auto] [&_li]:items-center [&_li]:gap-2 [&_li[aria-current]]:font-bold [&_li_svg]:w-4 [&_li_svg]:h-4"
        >
          {combatants.map((combatant, index) => {
            const current = index === currentTurnIndex;
            const down = combatant.hp !== undefined && combatant.hp.current <= 0;
            return (
              <li
                key={combatant.id}
                aria-current={current ? "step" : undefined}
                data-down={down || undefined}
              >
                <span className="font-normal text-[length:var(--text-lg)] leading-none [font-family:var(--font-stencil)] tabular-nums">
                  {combatant.score}
                </span>
                <span className="[[data-side-panel-initiative]_li[data-down]_&]:[text-decoration:line-through] [[data-side-panel-initiative]_li[data-down]_&]:text-muted">
                  {combatant.name}
                </span>
                {current && <IconChevronLeft aria-label="vez atual" stroke={2.4} />}
                {down && <span className="text-[length:var(--text-xs)] text-muted">fora</span>}
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
