import type { RollRecord, RollRequest } from "@/types/dice";

export interface Play {
  attack?: RollRecord;
  damage?: RollRecord;
  roll?: RollRecord;
}

const SEPARATOR = " · ";
const ATTACK = /^Teste · /;
const DAMAGE = /^Dano(?: crítico)? · /;
const FORMULA = /^\d+d\d+/;
const MOMENT = /(?:^| · )momento ([+−])(\d+)$/;

const labelOf = (roll: RollRecord) => roll.label ?? `${roll.rolls.length}d${roll.sides}`;

function damageName(label: string): string {
  const parts = label.replace(DAMAGE, "").split(SEPARATOR);
  while (parts.length > 1 && FORMULA.test(parts.at(-1) ?? "")) {
    parts.pop();
  }
  return parts.join(SEPARATOR);
}

function playOf(roll: RollRecord): Play {
  const label = labelOf(roll);
  if (ATTACK.test(label)) return { attack: roll };
  return DAMAGE.test(label) ? { damage: roll } : { roll };
}

function belongs(damage: RollRecord, attack: RollRecord): boolean {
  const title = labelOf(attack).replace(ATTACK, "");
  const name = damageName(labelOf(damage));
  return (
    damage.characterId === attack.characterId &&
    (title === name || title.startsWith(name + SEPARATOR))
  );
}

export function groupPlays(rolls: readonly RollRecord[]): Play[] {
  return rolls.map(playOf).reduce<Play[]>((plays, play) => {
    const last = plays.at(-1);
    if (play.attack && last?.damage && !last.attack && belongs(last.damage, play.attack)) {
      last.attack = play.attack;
    } else {
      plays.push(play);
    }
    return plays;
  }, []);
}

export function playName({ attack, damage, roll }: Play): string {
  if (damage) return damageName(labelOf(damage));
  if (attack) return labelOf(attack).replace(ATTACK, "");
  return roll ? labelOf(roll) : "";
}

export function repeatRequest(roll: RollRecord): RollRequest {
  const [, sign, amount = "0"] = MOMENT.exec(roll.label ?? "") ?? [];
  return {
    sides: roll.sides,
    count: roll.rolls.length,
    modifier: roll.modifier - Number(amount) * (sign === "−" ? -1 : 1),
    mode: roll.mode,
    label: roll.label?.replace(MOMENT, "") || undefined,
    ...(roll.riskDice ? { riskDice: roll.riskDice } : {}),
  };
}
