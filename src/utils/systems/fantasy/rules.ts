import type { RollRequest } from "@/types/dice";
import type {
  Ability,
  FantasySheet,
  FantasySkill,
  FantasySpell,
  Slot,
  SpellRoll,
  Stance,
} from "@/types/fantasy";
import { formatExpression, MAX_WRITTEN_DICE, parseDiceExpression } from "@/utils/dice/dice";
import { FANTASY_SKILLS } from "./labels";
import { LIFE } from "./schema";

const DEATH_MARKS = 3;

export const modifier = (score: number): number => Math.floor((score - 10) / 2);

export const proficiency = (level: number): number => 2 + Math.floor((level - 1) / 4);

export function skillBonus(sheet: FantasySheet, skill: FantasySkill): number {
  const { ability } = FANTASY_SKILLS[skill];
  return modifier(sheet.abilities[ability]) + sheet.skills[skill] * proficiency(sheet.level);
}

export function saveBonus(sheet: FantasySheet, ability: Ability): number {
  return modifier(sheet.abilities[ability]) + (sheet.saves[ability] ? proficiency(sheet.level) : 0);
}

export const initiative = (sheet: FantasySheet): number =>
  modifier(sheet.abilities.des) + sheet.initiativeBonus;

export function spellNumbers(sheet: FantasySheet): { difficulty: number; attack: number } | null {
  if (!sheet.spellAbility) return null;
  const attack = modifier(sheet.abilities[sheet.spellAbility]) + proficiency(sheet.level);
  return { difficulty: 8 + attack, attack };
}

const CANTRIP_LEVELS = [5, 11, 17];

const readAmount = (text: string) =>
  /^\d+$/.test(text) ? { count: 0, sides: 0, modifier: Number(text) } : parseDiceExpression(text);

export function spellDice(
  sheet: FantasySheet,
  spell: Pick<FantasySpell, "level">,
  roll: SpellRoll,
  circle: number,
): string {
  const base = parseDiceExpression(roll.dice);
  if (!base) return roll.dice;
  const higher = readAmount(roll.higher);
  const times =
    spell.level === 0
      ? CANTRIP_LEVELS.filter((level) => level <= sheet.level).length
      : Math.max(0, circle - spell.level);
  const groups = [{ count: base.count, sides: base.sides }, ...(base.extra ?? [])];
  for (const group of higher && times > 0 ? [higher, ...(higher.extra ?? [])] : []) {
    if (group.count === 0) continue;
    const same = groups.findIndex(({ sides }) => sides === group.sides);
    const count = group.count * times;
    if (same < 0) groups.push({ count, sides: group.sides });
    else groups[same] = { sides: group.sides, count: (groups[same]?.count ?? 0) + count };
  }
  const ability =
    roll.ability && sheet.spellAbility ? modifier(sheet.abilities[sheet.spellAbility]) : 0;
  const [first = base, ...extra] = groups;
  return formatExpression(
    { ...first, modifier: base.modifier + (higher?.modifier ?? 0) * times + ability, extra },
    "-",
  );
}

export function castingCircles(
  sheet: FantasySheet,
  level: number,
): { circle: number; left: number; max: number }[] {
  return sheet.slots.flatMap(({ max, spent }, index) =>
    max > 0 && index + 1 >= level && level > 0
      ? [{ circle: index + 1, left: max - spent, max }]
      : [],
  );
}

export const highestCircle = (sheet: FantasySheet): number =>
  sheet.slots.findLastIndex(({ max }) => max > 0) + 1;

export function criticalDamage(dice: string, rule = "dobro"): string {
  const expression = parseDiceExpression(dice);
  if (!expression) return dice;
  const { count, sides, modifier: flat, extra = [] } = expression;
  const base = [{ count, sides }, ...extra];
  if (rule === "maximo") {
    const added = base.reduce((total, group) => total + group.count * group.sides, 0);
    return formatExpression({ count, sides, modifier: flat + added, extra }, "-");
  }
  const groups = base.flatMap((group) => {
    const doubled = group.count * 2;
    return doubled > MAX_WRITTEN_DICE
      ? [
          { count: MAX_WRITTEN_DICE, sides: group.sides },
          { count: doubled - MAX_WRITTEN_DICE, sides: group.sides },
        ]
      : [{ count: doubled, sides: group.sides }];
  });
  const [first = { count, sides }, ...others] = groups;
  return formatExpression({ ...first, modifier: flat, extra: others }, "-");
}

export function d20Request(bonus: number, stance: Stance, label: string): RollRequest {
  return {
    sides: 20,
    count: stance === "normal" ? 1 : 2,
    modifier: bonus,
    mode: stance === "disadvantage" ? "keep-lowest" : "keep-highest",
    label,
  };
}

export function setSlots(sheet: FantasySheet, index: number, change: Partial<Slot>): FantasySheet {
  return {
    ...sheet,
    slots: sheet.slots.map((slot, at) => {
      if (at !== index) return slot;
      const next = { ...slot, ...change };
      return { max: next.max, spent: Math.max(0, Math.min(next.max, next.spent)) };
    }),
  };
}

const rested = (sheet: FantasySheet, resets: (reset: "short" | "long") => boolean) =>
  sheet.features.map((feature) =>
    feature.uses && resets(feature.uses.reset)
      ? { ...feature, uses: { ...feature.uses, spent: 0 } }
      : feature,
  );

const unspent = ({ max }: Slot): Slot => ({ max, spent: 0 });

export function shortRest(sheet: FantasySheet): FantasySheet {
  return {
    ...sheet,
    features: rested(sheet, (reset) => reset === "short"),
    slots: sheet.slotReset === "short" ? sheet.slots.map(unspent) : sheet.slots,
  };
}

export function longRest(sheet: FantasySheet): FantasySheet {
  const life = sheet.bars.find(({ id }) => id === LIFE);
  return {
    ...sheet,
    features: rested(sheet, () => true),
    slots: sheet.slots.map(unspent),
    hitDice: { ...sheet.hitDice, spent: 0 },
    deathSaves: { passed: 0, failed: 0 },
    vitals: { ...sheet.vitals, [LIFE]: life?.max ?? 0 },
    tempVitals: { ...sheet.tempVitals, [LIFE]: 0 },
  };
}

export function withSpentFrom(current: FantasySheet, earlier: FantasySheet): FantasySheet {
  const spent = new Map(earlier.features.map(({ id, uses }) => [id, uses?.spent ?? 0]));
  return {
    ...current,
    features: current.features.map((feature) =>
      feature.uses
        ? {
            ...feature,
            uses: {
              ...feature.uses,
              spent: Math.min(feature.uses.max, spent.get(feature.id) ?? feature.uses.spent),
            },
          }
        : feature,
    ),
    slots: current.slots.map(({ max }, index) => ({
      max,
      spent: Math.min(max, earlier.slots[index]?.spent ?? 0),
    })),
    hitDice: { ...current.hitDice, spent: earlier.hitDice.spent },
    deathSaves: earlier.deathSaves,
  };
}

export function deathSave(marks: FantasySheet["deathSaves"], die: number, loss = 0) {
  if (die === 20) return { passed: 0, failed: 0, wakes: true };
  const more = (value: number, by: number) => Math.min(DEATH_MARKS, value + by);
  return die + loss >= 10
    ? { ...marks, passed: more(marks.passed, 1), wakes: false }
    : { ...marks, failed: more(marks.failed, die === 1 ? 2 : 1), wakes: false };
}
