import { IconDice5, IconSword } from "@tabler/icons-react";
import { RollCell } from "@/components/RollCell";
import { attackTest, damageRoll, sheetAttackTest } from "@/utils/characters/sheet";
import { formatExpression } from "@/utils/dice/dice";
import type { CharacterData, SheetAttack } from "@/types/character";
import type { RollRequest } from "@/types/dice";

interface AttackListProps {
  attacks: SheetAttack[];
  data?: CharacterData;
  onRoll: (request: RollRequest, damageText?: string) => void;
}

const diceText = (request: RollRequest) => formatExpression({ count: 1, modifier: 0, ...request });

export function AttackList({ attacks, data, onRoll }: AttackListProps) {
  if (attacks.length === 0) return null;
  return (
    <ul className="grid gap-2 m-0 p-0 list-none" aria-label="Ataques">
      {attacks.map((attack) => {
        const damage = damageRoll(attack, data?.attributes);
        const test = data ? sheetAttackTest(data, attack) : attackTest(attack);
        const damageValue = damage ? diceText(damage) : "sem dano";
        return (
          <li
            key={attack.id}
            className="grid gap-2.5 py-2.5 px-3 bg-surface border border-line rounded-md"
          >
            <h3 className="m-0 [font:700_var(--text-control)/1.35_var(--font-sans)] wrap-anywhere">
              {attack.name}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <RollCell
                icon={IconDice5}
                caption="Atacar"
                value={diceText(test)}
                label={`Atacar ${diceText(test)} com ${attack.name}`}
                onClick={() => onRoll(test)}
              />
              <RollCell
                icon={IconSword}
                caption="Dano"
                value={damageValue}
                label={`Dano ${damageValue} de ${attack.name}`}
                disabled={!damage}
                onClick={() => damage && onRoll(damage, attack.damage)}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
