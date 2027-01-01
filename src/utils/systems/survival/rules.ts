import type { RollRequest, RollResult } from "@/types/dice";
import type {
  Outburst,
  SurvivalAttribute,
  SurvivalLabel,
  SurvivalSheet,
  SurvivalSkill,
} from "@/types/survival";
import { sameText } from "@/utils/search";
import { clamp } from "@/utils/schema";
import { barValues, NAME_LIMIT } from "../blockSheet";
import { LABELS, MAX_TENSION, survivalBars } from "./schema";
import { ATTRIBUTE_SKILLS, OUTBURSTS, WORST_OUTBURST } from "./texts";

export const MAX_ADJUST = 3;
export const DANGER_CLOCK = { id: "perigo", name: "Perigo", segments: 6 };
export const OUTBURST_LABEL = "Descontrole";

type Named = Pick<SurvivalSheet, "labels">;

export const labelOf = ({ labels }: Named, key: SurvivalLabel): string =>
  labels[key] ?? LABELS[key];

export const attributeOf = (skill: SurvivalSkill): SurvivalAttribute =>
  (Object.keys(ATTRIBUTE_SKILLS) as SurvivalAttribute[]).find((attribute) =>
    (ATTRIBUTE_SKILLS[attribute] as readonly SurvivalSkill[]).includes(skill),
  ) ?? "forca";

export const tensionOf = (sheet: SurvivalSheet): number =>
  barValues(sheet).find(({ id }) => id === "tensao")?.current ?? 0;

export function setAttribute(
  sheet: SurvivalSheet,
  key: SurvivalAttribute,
  value: number,
): SurvivalSheet {
  const attributes = { ...sheet.attributes, [key]: value };
  return { ...sheet, attributes, bars: survivalBars({ ...sheet, attributes }) };
}

export function renameLabel(sheet: SurvivalSheet, key: SurvivalLabel, name: string): SurvivalSheet {
  const typed = name.trim().slice(0, NAME_LIMIT);
  const labels = { ...sheet.labels, [key]: typed === LABELS[key] ? undefined : typed || undefined };
  return { ...sheet, labels, bars: survivalBars({ ...sheet, labels }) };
}

export function commonDice(
  sheet: SurvivalSheet,
  skill: SurvivalSkill,
  adjust: number,
  fromConditions = 0,
): number {
  const points = sheet.attributes[attributeOf(skill)] + sheet.skills[skill];
  return Math.max(1, points + clamp(adjust, -MAX_ADJUST, MAX_ADJUST) + fromConditions);
}

export function testRequest(
  sheet: SurvivalSheet,
  skill: SurvivalSkill,
  adjust: number,
  fromConditions = 0,
): RollRequest {
  const riskDice = tensionOf(sheet);
  return {
    sides: 6,
    count: commonDice(sheet, skill, adjust, fromConditions) + riskDice,
    mode: "count-sixes",
    riskDice,
    label: labelOf(sheet, skill),
  };
}

export const tensionRise = (sheet: SurvivalSheet, rule = "sobe"): 0 | 1 =>
  rule === "fica" || tensionOf(sheet) >= MAX_TENSION ? 0 : 1;

export function lostControl({ rolls, riskDice = 0, mode }: RollResult): number {
  if (mode !== "count-sixes" || riskDice === 0) return 0;
  return rolls.slice(-riskDice).filter((value) => value === 1).length;
}

export function outburst(value: number): Outburst {
  return OUTBURSTS.find(({ upTo }) => value <= upTo) ?? WORST_OUTBURST;
}

export function weaponDamage({ damage }: { damage: number }, hits: number): number {
  return hits > 0 ? damage + hits - 1 : 0;
}

export const isDangerClock = ({ id, name }: { id: string; name: string }): boolean =>
  id === DANGER_CLOCK.id || sameText(name, DANGER_CLOCK.name);

export function dangerCheck(filled: number, die: number): { arrives: boolean; filled: number } {
  const arrives = die <= filled;
  return { arrives, filled: arrives ? 1 : filled };
}
