import { IconTargetArrow } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { DicePicker } from "@/components/DicePicker";
import { PanelNote } from "@/components/PanelText";
import { textButtonClass } from "@/components/TextButton";
import {
  DIE_SIDES,
  formatExpression,
  formatModifier,
  MAX_ROLLS,
  totalText,
  totalUnit,
} from "@/utils/dice/dice";
import type { RollRequest, RollResult } from "@/types/dice";

interface DicePanelProps {
  rolls: RollResult[];
  campaignId: string | null;
  onRoll: (request: RollRequest) => void;
  onApply: (roll: RollResult) => void;
}

function describe(roll: RollResult) {
  const modifier = roll.modifier === 0 ? "" : ` ${formatModifier(roll.modifier)}`;
  return `${roll.label ?? formatExpression(roll)}: ${roll.rolls.join(", ")}${modifier}`;
}

export function DicePanel({ rolls, campaignId, onRoll, onApply }: DicePanelProps) {
  const [latest] = rolls;

  return (
    <Card label="Dados" title="Rolar">
      <DicePicker onRoll={onRoll}>
        {latest && latest.sides !== DIE_SIDES.d20 && latest.total > 0 && !totalUnit(latest) && (
          <Button onClick={() => onApply(latest)}>
            <IconTargetArrow aria-hidden="true" />
            Aplicar {latest.total} em alguém
          </Button>
        )}
        <h3 className="m-0 mt-1 [font:700_var(--text-lg)/1.2_var(--font-sans)]">Últimas</h3>
        <p className="sr-only" aria-live="polite">
          {latest && `${describe(latest)}. Total ${totalText(latest)}`}
        </p>
        {latest ? (
          <ol className="m-0 p-0 list-none" aria-label="Últimas rolagens">
            {rolls.map((roll) => (
              <li
                key={roll.id}
                className="flex items-center justify-between gap-2 py-2 border-t border-line [font:400_var(--text-md)/1.35_var(--font-sans)]"
              >
                <span className="min-w-0">{describe(roll)}</span>
                <b className="flex-none whitespace-nowrap [font:400_var(--text-xl)/1_var(--font-stencil)]">
                  {roll.total}
                  {totalUnit(roll) && (
                    <small className="ml-1 [font:600_var(--text-sm)/1.2_var(--font-sans)]">
                      {totalUnit(roll)}
                    </small>
                  )}
                </b>
              </li>
            ))}
          </ol>
        ) : (
          <PanelNote>As rolagens do mestre não aparecem para os jogadores.</PanelNote>
        )}
        {rolls.length >= MAX_ROLLS && (
          <PanelNote>
            Mostrando as últimas {MAX_ROLLS} rolagens. As mais antigas saíram desta lista.
          </PanelNote>
        )}
        {campaignId && rolls.length > 1 && (
          <Link
            to={`/campanhas/${campaignId}#rolagens`}
            target="_blank"
            className={textButtonClass()}
          >
            Ver o histórico das fichas na campanha
          </Link>
        )}
      </DicePicker>
    </Card>
  );
}
