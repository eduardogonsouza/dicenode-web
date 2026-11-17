import { createId } from "@/utils/id";
import type { DiceExpression, DieType, RollRecord, RollRequest, RollResult } from "@/types/dice";

export const DIE_SIDES: Record<DieType, number> = {
  d4: 4,
  d6: 6,
  d8: 8,
  d10: 10,
  d12: 12,
  d20: 20,
  d100: 100,
};

export const DICE_TYPES = Object.keys(DIE_SIDES) as DieType[];

const MAX_DICE = 20;

const EXPRESSION = /(\d{0,2})\s*d\s*(\d{1,3})\s*(?:([+-])\s*(\d{1,3}))?/i;

function dieTypeForSides(sides: number): DieType {
  return DICE_TYPES.find((die) => DIE_SIDES[die] === sides) ?? "d20";
}

export function rollDice({
  sides,
  count = 1,
  modifier = 0,
  mode = "keep-highest",
  label,
}: RollRequest): RollResult {
  const dice = Math.max(1, Math.min(MAX_DICE, Math.round(count)));
  const faces = Math.max(2, Math.round(sides));
  const rolls = Array.from({ length: dice }, () => Math.floor(Math.random() * faces) + 1);
  const base =
    mode === "sum"
      ? rolls.reduce((sum, value) => sum + value, 0)
      : mode === "keep-lowest"
        ? Math.min(...rolls)
        : Math.max(...rolls);
  return {
    id: createId("roll"),
    die: dieTypeForSides(faces),
    sides: faces,
    count: dice,
    modifier,
    rolls,
    total: base + modifier,
    timestamp: clockTime(new Date()),
    ...(label ? { label } : {}),
  };
}

function clockTime(date: Date): string {
  return date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function rollFromRecord(record: RollRecord): RollResult {
  return {
    id: record.id,
    die: dieTypeForSides(record.sides),
    sides: record.sides,
    count: record.rolls.length,
    modifier: record.modifier,
    rolls: record.rolls,
    total: record.total,
    timestamp: clockTime(new Date(record.createdAt)),
    ...(record.label ? { label: record.label } : {}),
  };
}

export function parseDiceExpression(text: string): DiceExpression | null {
  const match = EXPRESSION.exec(text);
  if (!match) {
    return null;
  }
  const sides = Number(match[2]);
  if (!Number.isFinite(sides) || sides < 2 || sides > 100) {
    return null;
  }
  const count = match[1] ? Number(match[1]) : 1;
  if (!Number.isFinite(count) || count < 1 || count > MAX_DICE) {
    return null;
  }
  const modifier = match[4] ? Number(match[4]) * (match[3] === "-" ? -1 : 1) : 0;
  return { count, sides, modifier: Number.isFinite(modifier) ? modifier : 0 };
}

export function formatExpression(
  { count, sides, modifier }: DiceExpression,
  minusSign = "−",
): string {
  const base = `${count}d${sides}`;
  if (modifier === 0) {
    return base;
  }
  return `${base}${modifier > 0 ? "+" : minusSign}${Math.abs(modifier)}`;
}

export function formatModifier(value: number): string {
  return `${value >= 0 ? "+" : "−"}${Math.abs(value)}`;
}

export function keptDice(roll: RollResult): boolean[] {
  const base = roll.total - roll.modifier;
  const sum = roll.rolls.reduce((total, value) => total + value, 0);
  if (sum === base) {
    return roll.rolls.map(() => true);
  }
  const kept = roll.rolls.indexOf(base);
  return roll.rolls.map((_, index) => index === kept);
}
