import { createId } from "@/utils/id";
import type {
  DiceExpression,
  DiceGroup,
  DieType,
  RollMode,
  RollRecord,
  RollRequest,
  RollResult,
} from "@/types/dice";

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

export const MAX_ROLLS = 20;
export const MAX_WRITTEN_DICE = 20;
const MAX_THROWN_DICE = 200;
const MAX_SIDES = 100;
const MAX_MODIFIER = 999;
const MAX_EXTRA_GROUPS = 5;
const MAX_IGNORED_TEXT = 30;
const DAMAGE_WORDS = new Set(
  "de dano corte cortante impacto perfuração perfurante balístico fogo frio eletricidade químico mental sangue morte conhecimento energia medo paranormal".split(
    " ",
  ),
);

const DICE = String.raw`(\d*)\s*d\s*(\d+)`;
const SIGN = String.raw`[+\-−]`;
const FIRST_DICE = new RegExp(DICE, "i");
const NEXT_TERM = new RegExp(
  String.raw`^(?:[\p{L}\s]*\+\s*${DICE}|\s*(${SIGN})\s*(\d+)(?!\d|\s*d\s*\d))`,
  "iu",
);
const UNREAD_TERM = new RegExp(
  String.raw`^(?:\s*${SIGN}\s*\d|[\p{L}\s]*${SIGN}\s*\d*\s*d\s*\d)`,
  "iu",
);

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const timesOf = (rolls: number[], face: number) => rolls.filter((value) => value === face).length;

const KEPT_VALUE: Record<RollMode, (rolls: number[]) => number> = {
  sum,
  "keep-highest": (rolls) => Math.max(...rolls),
  "keep-lowest": (rolls) => Math.min(...rolls),
  "count-sixes": (rolls) => timesOf(rolls, 6),
  "count-ones": (rolls) => timesOf(rolls, 1),
};

const COUNTED_FACE: Partial<Record<RollMode, number>> = { "count-sixes": 6, "count-ones": 1 };

function dieTypeForSides(sides: number): DieType {
  return DICE_TYPES.find((die) => DIE_SIDES[die] === sides) ?? "d20";
}

const RANDOM_RANGE = 2 ** 32;

function randomFace(sides: number): number {
  const fairLimit = RANDOM_RANGE - (RANDOM_RANGE % sides);
  const [value = 0] = crypto.getRandomValues(new Uint32Array(1));
  return value < fairLimit ? (value % sides) + 1 : randomFace(sides);
}

const throwGroup = ({ count, sides }: DiceGroup) =>
  Array.from({ length: count }, () => randomFace(sides));

export function rollDice({
  sides,
  count = 1,
  modifier = 0,
  extra,
  mode = "keep-highest",
  label,
  riskDice,
}: RollRequest): RollResult {
  const dice = Math.max(1, Math.min(MAX_THROWN_DICE, Math.round(count)));
  const faces = Math.max(2, Math.round(sides));
  const thrown = [{ count: dice, sides: faces }, ...(extra ?? [])].map(throwGroup);
  return {
    id: createId("roll"),
    die: dieTypeForSides(faces),
    sides: faces,
    count: dice,
    modifier,
    rolls: thrown.flat(),
    total: sum(thrown.map(KEPT_VALUE[mode])) + modifier,
    timestamp: clockTime(new Date()),
    ...(extra ? { extra } : {}),
    ...(label ? { label } : {}),
    ...(COUNTED_FACE[mode] ? { mode, riskDice: riskDice ?? 0 } : {}),
  };
}

export function pushRoll(roll: RollResult, extraRisk: 0 | 1): RollResult {
  const { riskDice = 0 } = roll;
  const firstRisk = roll.rolls.length - riskDice;
  const kept = (value: number, index: number) => value === 6 || (value === 1 && index >= firstRisk);
  const rolls = [
    ...roll.rolls.map((value, index) => (kept(value, index) ? value : randomFace(roll.sides))),
    ...throwGroup({ count: extraRisk, sides: roll.sides }),
  ];
  return {
    ...roll,
    id: createId("roll"),
    rolls,
    count: rolls.length,
    total: timesOf(rolls, 6),
    riskDice: riskDice + extraRisk,
    pushedFrom: roll.id,
    timestamp: clockTime(new Date()),
  };
}

export function splitRoll({ extra = [], ...main }: RollRequest): RollRequest[] {
  if (extra.length === 0) {
    return [main];
  }
  const { mode, label } = main;
  return [main, ...extra.map((group) => ({ ...group, mode }))].map((part) => ({
    ...part,
    label: [label, formatExpression({ count: 1, modifier: 0, ...part })]
      .filter(Boolean)
      .join(" · "),
  }));
}

export function mergeRolls({ extra, label }: RollRequest, parts: RollResult[]): RollResult {
  const [first, ...others] = parts;
  if (!first) {
    throw new Error("rolagem sem dados");
  }
  return others.length === 0
    ? first
    : {
        ...first,
        extra,
        label,
        rolls: parts.flatMap((part) => part.rolls),
        total: sum(parts.map((part) => part.total)),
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
    ...(COUNTED_FACE[record.mode]
      ? {
          mode: record.mode,
          riskDice: record.riskDice ?? 0,
          recorded: true,
          ...(record.pushedFrom ? { pushedFrom: record.pushedFrom } : {}),
        }
      : {}),
  };
}

const writtenGroup = (count: string | undefined, sides: string | undefined): DiceGroup => ({
  count: count ? Number(count) : 1,
  sides: Number(sides),
});

const isRollable = ({ count, sides }: DiceGroup) =>
  count >= 1 && count <= MAX_WRITTEN_DICE && sides >= 2 && sides <= MAX_SIDES;

function unreadWords(text: string): string {
  return text
    .replace(/[()[\].,;:]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !DAMAGE_WORDS.has(word.toLowerCase()))
    .join(" ");
}

interface WrittenDice {
  expression: DiceExpression | null;
  before: string;
  after: string;
}

function readDice(text: string): WrittenDice {
  const first = FIRST_DICE.exec(text);
  if (!first) {
    return { expression: null, before: unreadWords(text), after: "" };
  }
  const main = writtenGroup(first[1], first[2]);
  const extra: DiceGroup[] = [];
  const between: string[] = [];
  let modifier = 0;
  let rest = text.slice(first.index + first[0].length);
  for (let term = NEXT_TERM.exec(rest); term; term = NEXT_TERM.exec(rest)) {
    const [written, count, sides, sign, flat] = term;
    if (sides) {
      extra.push(writtenGroup(count, sides));
      between.push(written.slice(0, written.indexOf("+")));
    } else {
      modifier += sign === "+" ? Number(flat) : -Number(flat);
    }
    rest = rest.slice(written.length);
  }
  const understood =
    !UNREAD_TERM.test(rest) &&
    [main, ...extra].every(isRollable) &&
    extra.length <= MAX_EXTRA_GROUPS &&
    Math.abs(modifier) <= MAX_MODIFIER;
  return {
    expression: understood ? { ...main, modifier, ...(extra.length > 0 ? { extra } : {}) } : null,
    before: unreadWords(text.slice(0, first.index)),
    after: unreadWords([...between, rest].join(" ")),
  };
}

export const parseDiceExpression = (text: string) => readDice(text).expression;

export function parseTypedDice(text: string): {
  expression: DiceExpression | null;
  unread: string;
} {
  const { expression, before, after } = readDice(text);
  const unread = [before, after].filter(Boolean).join(" … ");
  return { expression: unread ? null : expression, unread };
}

export function ignoredDiceNote(text: string): string {
  const { expression, after } = readDice(text);
  if (!expression || !after) {
    return "";
  }
  const shown = after.length > MAX_IGNORED_TEXT ? `${after.slice(0, MAX_IGNORED_TEXT)}…` : after;
  return ` (sem contar “${shown}”)`;
}

export function formatExpression(
  { count, sides, modifier, extra = [] }: DiceExpression,
  minusSign = "−",
): string {
  const base = [{ count, sides }, ...extra]
    .map((group) => `${group.count}d${group.sides}`)
    .join("+");
  if (modifier === 0) {
    return base;
  }
  return `${base}${modifier > 0 ? "+" : minusSign}${Math.abs(modifier)}`;
}

export function formatModifier(value: number): string {
  return `${value >= 0 ? "+" : "−"}${Math.abs(value)}`;
}

function rolledGroups({ rolls, extra = [] }: RollResult): number[][] {
  const extraCounts = extra.map((group) => group.count);
  let start = 0;
  return [rolls.length - sum(extraCounts), ...extraCounts].map((count) => {
    const group = rolls.slice(start, start + count);
    start += count;
    return group;
  });
}

export function totalUnit({ mode, total }: Pick<RollResult, "mode" | "total">): string {
  if (mode === "count-sixes") return total === 1 ? "acerto" : "acertos";
  if (mode === "count-ones") return total === 1 ? "gasto" : "gastos";
  return "";
}

export const totalText = (roll: Pick<RollResult, "mode" | "total">): string =>
  [roll.total, totalUnit(roll)].filter((part) => part !== "").join(" ");

export function keptDice(roll: RollResult): boolean[] {
  const face = roll.mode && COUNTED_FACE[roll.mode];
  if (face) {
    return roll.rolls.map((value) => value === face);
  }
  const base = roll.total - roll.modifier;
  if (sum(roll.rolls) === base) {
    return roll.rolls.map(() => true);
  }
  const groups = rolledGroups(roll);
  const { "keep-highest": highest, "keep-lowest": lowest } = KEPT_VALUE;
  const keep = sum(groups.map(highest)) === base ? highest : lowest;
  return groups.flatMap((group) => {
    const kept = group.indexOf(keep(group));
    return group.map((_, index) => index === kept);
  });
}
