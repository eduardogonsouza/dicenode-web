import { z } from "zod";
import type { BarValue, BlockSheet, SheetBar, SheetRoll } from "@/types/blockSheet";
import type { RollRequest } from "@/types/dice";
import { parseDiceExpression } from "@/utils/dice/dice";
import {
  asObject,
  clamp,
  freeText,
  list,
  looseInteger,
  looseNumber,
  optionalText,
  requiredText,
} from "@/utils/schema";
import { applyConditions, type VitalsDiff } from "@/utils/characters/vitalsDiff";
import { archiveVariantList, legacyAssetIds } from "@/utils/tabletop/model/tokenVariants";

type SheetVersion = 1 | 2 | 3;

const NEWEST_VERSION: SheetVersion = 3;

export const MAX_BARS = 6;
export const MAX_NUMBERS = 40;
export const MAX_ROLLS = 40;
export const MAX_SHEET_CONDITIONS = 40;
export const NAME_LIMIT = 40;
export const ENTRY_NAME_LIMIT = 80;
export const ENTRY_TEXT_LIMIT = 8_000;
export const DICE_LIMIT = 60;
export const NUMBER_LIMIT = 9_999;
export const BAR_LIMIT = 9_999;
const TEMP_LIMIT = 1_000;
const NOTES_LIMIT = 100_000;

const entryId = requiredText(NAME_LIMIT);
const entryName = requiredText(NAME_LIMIT);
const amount = looseInteger(0, 0, BAR_LIMIT);

const barSchema = z.object({ id: entryId, name: entryName, max: amount });
const numberSchema = z.object({
  id: entryId,
  name: entryName,
  value: looseInteger(0, -NUMBER_LIMIT, NUMBER_LIMIT),
});
const rollSchema = z.object({
  id: entryId,
  name: entryName,
  dice: requiredText(DICE_LIMIT),
  mode: z.literal("count-sixes").optional().catch(undefined),
});

export function uniqueEntries<T extends { id: string }>(entry: z.ZodType<T>, limit: number) {
  return list(entry, Number.POSITIVE_INFINITY).transform((entries) => {
    const seen = new Set<string>();
    return entries.filter(({ id }) => !seen.has(id) && seen.add(id)).slice(0, limit);
  });
}

const levels = z
  .record(z.string(), z.unknown())
  .catch({})
  .transform((entries) =>
    Object.fromEntries(
      Object.entries(entries).flatMap(([id, value]) =>
        typeof value === "number" && Number.isFinite(value)
          ? [[id, clamp(Math.round(value), 0, BAR_LIMIT)]]
          : [],
      ),
    ),
  );

export const blockSheetShape = {
  bars: uniqueEntries(barSchema, MAX_BARS),
  numbers: uniqueEntries(numberSchema, MAX_NUMBERS),
  rolls: uniqueEntries(rollSchema, MAX_ROLLS),
  notes: freeText(NOTES_LIMIT),
  vitals: levels,
  tempVitals: levels,
  conditions: list(requiredText(80), MAX_SHEET_CONDITIONS),
  tokenAssetId: optionalText,
  tokenVariantAssetIds: legacyAssetIds,
  tokenVariants: archiveVariantList,
};

const blockSheet = z.object(blockSheetShape);

export const versionFor = (
  lists: readonly (readonly unknown[])[],
  since: SheetVersion = 2,
): SheetVersion => (lists.some(({ length }) => length > 0) ? since : 1);

const firstVersion = (): SheetVersion => 1;

export function readVersioned<T extends object>(
  schema: z.ZodType<T>,
  raw: unknown,
  versionOf: (data: T) => SheetVersion = firstVersion,
): { data: T & { v: number }; readOnly: boolean } {
  const source = asObject(raw);
  const version = looseNumber(1, 1, Number.MAX_SAFE_INTEGER)
    .transform(Math.floor)
    .parse("v" in source ? source.v : 1);
  if (version > NEWEST_VERSION) {
    return { data: { ...schema.parse({}), v: version }, readOnly: true };
  }
  const data = schema.parse(source);
  return { data: { ...data, v: versionOf(data) }, readOnly: false };
}

export function normalizeBlockSheet(raw: unknown): { data: BlockSheet; readOnly: boolean } {
  return readVersioned(blockSheet, raw);
}

type BarSource = Pick<BlockSheet, "bars" | "vitals" | "tempVitals">;

function valueOf(sheet: BarSource, bar: SheetBar): BarValue {
  return {
    ...bar,
    current: Math.min(bar.max, sheet.vitals[bar.id] ?? bar.max),
    temp: sheet.tempVitals[bar.id] ?? 0,
  };
}

export function barValues(sheet: BarSource): BarValue[] {
  return sheet.bars.map((bar) => valueOf(sheet, bar));
}

const RISING_BARS: ReadonlySet<string> = new Set(["tensao"]);

export function isCritical(id: string, current: number, max: number | null): boolean {
  if (!max) return false;
  return RISING_BARS.has(id) ? current >= max : current <= max / 4;
}

const SHOWN_BARS = 3;

export function firstBars(bars: readonly BarValue[]) {
  return bars.slice(0, SHOWN_BARS).map(({ id, name, current, max }) => ({
    id,
    label: name,
    name,
    current,
    limit: max,
  }));
}

export function applyBarsDiff<T extends BlockSheet>(sheet: T, diff: VitalsDiff): T {
  const vitals = { ...sheet.vitals };
  const tempVitals = { ...sheet.tempVitals };
  for (const bar of sheet.bars) {
    const asked = diff.tempBars?.[bar.id];
    if (asked !== undefined) {
      tempVitals[bar.id] = clamp(Math.round(asked), 0, TEMP_LIMIT);
    }
    const delta = diff.bars?.[bar.id];
    if (delta) {
      const { current, temp } = valueOf({ bars: sheet.bars, vitals, tempVitals }, bar);
      const absorbed = Math.min(temp, Math.max(0, -delta));
      vitals[bar.id] = clamp(current + delta + absorbed, 0, bar.max);
      if (absorbed) {
        tempVitals[bar.id] = temp - absorbed;
      }
    }
  }
  return { ...sheet, vitals, tempVitals, conditions: applyConditions(sheet.conditions, diff) };
}

export function capBars(sheet: BlockSheet, diff: VitalsDiff): VitalsDiff {
  const { bars, ...rest } = diff;
  const room = new Map(barValues(sheet).map(({ id, max, current }) => [id, max - current]));
  const kept = Object.entries(bars ?? {}).flatMap(([id, delta]) => {
    const allowed = delta > 0 ? Math.min(delta, room.get(id) ?? 0) : delta;
    return allowed && room.has(id) ? [[id, allowed] as const] : [];
  });
  return kept.length ? { ...rest, bars: Object.fromEntries(kept) } : rest;
}

export function barsUndo(before: BlockSheet, after: BlockSheet): VitalsDiff {
  const earlier = new Map(barValues(before).map((bar) => [bar.id, bar]));
  const bars: Record<string, number> = {};
  const tempBars: Record<string, number> = {};
  for (const { id, current, temp } of barValues(after)) {
    const known = earlier.get(id);
    if (known && known.current !== current) bars[id] = known.current - current;
    if (known && known.temp !== temp) tempBars[id] = known.temp;
  }
  return {
    ...(Object.keys(bars).length ? { bars } : {}),
    ...(Object.keys(tempBars).length ? { tempBars } : {}),
  };
}

export function rollRequest({ name, dice, mode }: SheetRoll): RollRequest | null {
  const expression = parseDiceExpression(dice);
  return expression && { ...expression, ...(mode && { mode }), label: name };
}

export function firstBarDamage(sheet: Pick<BlockSheet, "bars">, amount: number): VitalsDiff {
  const first = sheet.bars[0];
  return first ? { bars: { [first.id]: -amount } } : {};
}
