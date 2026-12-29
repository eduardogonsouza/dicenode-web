import { IconDice5, IconFlame, IconPlus, IconSword } from "@tabler/icons-react";
import { RichValue } from "@/components/RichValue";
import { RollCell } from "@/components/RollCell";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import {
  attackDamageText,
  attackTest,
  criticalDamageRoll,
  criticalText,
  damageRoll,
  extraDamageRoll,
  sheetAttackTest,
  threatOf,
} from "@/utils/characters/sheet";
import { formatExpression } from "@/utils/dice/dice";
import type { CharacterData, SheetAttack } from "@/types/character";
import type { RollRequest, RollResult } from "@/types/dice";

type RollAttack = (request: RollRequest, damageText?: string, attackId?: string) => void;

export interface LastAttackRoll {
  attackId: string | undefined;
  roll: RollResult;
}

interface AttackRollsProps {
  attack: SheetAttack;
  data?: CharacterData;
  last?: LastAttackRoll | null;
  onRoll: RollAttack;
}

interface AttackListProps extends Omit<AttackRollsProps, "attack"> {
  attacks: SheetAttack[];
}

const diceText = (request: RollRequest) =>
  `${formatExpression({ count: 1, modifier: 0, ...request })}${request.mode === "keep-lowest" ? " pior" : ""}`;

export function AttackRolls({ attack, data, last, onRoll }: AttackRollsProps) {
  const damage = damageRoll(attack, data?.attributes);
  const critical = criticalDamageRoll(attack, data?.attributes);
  const extra = extraDamageRoll(attack);
  const test = data ? sheetAttackTest(data, attack) : attackTest(attack);
  const damageValue = damage ? diceText(damage) : "sem dano";
  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2 [&>:last-child:nth-child(odd)]:col-span-full">
        <RollCell
          icon={IconDice5}
          caption="Atacar"
          value={diceText(test)}
          label={`Atacar ${diceText(test)} com ${attack.name}`}
          onClick={() => onRoll({ ...test, threat: threatOf(attack) }, undefined, attack.id)}
        />
        <RollCell
          icon={IconSword}
          caption="Dano"
          value={damageValue}
          label={`Dano ${damageValue} de ${attack.name}`}
          disabled={!damage}
          onClick={() => damage && onRoll(damage, attackDamageText(attack), attack.id)}
        />
        {critical && (
          <RollCell
            icon={IconFlame}
            caption={`Crítico ${criticalText(attack)}`}
            value={diceText(critical)}
            label={`Dano crítico ${diceText(critical)} de ${attack.name}`}
            onClick={() => onRoll(critical, attackDamageText(attack), attack.id)}
          />
        )}
        {extra && (
          <RollCell
            icon={IconPlus}
            caption="Dano extra"
            value={diceText(extra)}
            label={`Dano extra ${diceText(extra)} de ${attack.name}`}
            onClick={() => onRoll(extra, attack.extraDamage, attack.id)}
          />
        )}
      </div>
      {last && last.attackId === attack.id && (
        <RollReadout roll={last.roll} className="py-2 px-3 rounded-sm" />
      )}
    </div>
  );
}

export function AttackList({ attacks, data, last, onRoll }: AttackListProps) {
  if (attacks.length === 0) return null;
  return (
    <ul className="grid gap-2 m-0 p-0 list-none" aria-label="Ataques">
      {attacks.map((attack) => {
        const facts = [attack.damageType, attack.range].filter(Boolean).join(" · ");
        return (
          <li
            key={attack.id}
            className="grid grid-cols-[minmax(0,1fr)] gap-2.5 py-2.5 px-3 bg-surface border border-line rounded-md"
          >
            <div className="grid gap-0.5">
              <h3 className="m-0 [font:700_var(--text-control)/1.35_var(--font-sans)] wrap-anywhere">
                {attack.name}
              </h3>
              {facts && (
                <p className="m-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-muted wrap-anywhere">
                  {facts}
                </p>
              )}
            </div>
            <AttackRolls attack={attack} data={data} last={last} onRoll={onRoll} />
            {!data && attack.notes && (
              <div className="[font:400_var(--text-sm)/1.5_var(--font-sans)] wrap-anywhere whitespace-pre-line [&_p]:m-0">
                <RichValue value={attack.notes} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
