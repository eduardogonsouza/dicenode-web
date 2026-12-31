import type { CharacterData, CharacterVitals } from "@/types/character";
import { adjustVital, setTempVital, VITALS, type VitalKey } from "@/utils/characters/sheet";

export interface VitalsDiff {
  pv?: number;
  pe?: number;
  san?: number;
  pd?: number;
  tempPv?: number;
  tempPe?: number;
  tempSan?: number;
  tempPd?: number;
  bars?: Record<string, number>;
  tempBars?: Record<string, number>;
  addConditions?: string[];
  removeConditions?: string[];
}

export const TEMP_OF = {
  pv: "tempPv",
  pe: "tempPe",
  san: "tempSan",
  pd: "tempPd",
} as const satisfies Record<VitalKey, keyof VitalsDiff>;

const VITAL_KEYS = VITALS.map((entry) => entry.key);

const without = (list: string[] = [], dropped: string[] = []) =>
  list.filter((id) => !dropped.includes(id));

const unique = (list: string[]) => [...new Set(list)];

function withConditions(diff: VitalsDiff, add: string[], remove: string[]): VitalsDiff {
  return {
    ...diff,
    ...(add.length ? { addConditions: unique(add) } : {}),
    ...(remove.length ? { removeConditions: unique(remove) } : {}),
  };
}

function mergeBars(a: VitalsDiff, b: VitalsDiff): VitalsDiff {
  const deltas = { ...a.bars };
  for (const [id, delta] of Object.entries(b.bars ?? {})) {
    deltas[id] = (deltas[id] ?? 0) + delta;
  }
  const bars = Object.entries(deltas).filter(([, delta]) => delta !== 0);
  const tempBars = { ...a.tempBars, ...b.tempBars };
  return {
    ...(bars.length ? { bars: Object.fromEntries(bars) } : {}),
    ...(Object.keys(tempBars).length ? { tempBars } : {}),
  };
}

export function mergeVitalsDiff(a: VitalsDiff, b: VitalsDiff): VitalsDiff {
  const merged: VitalsDiff = mergeBars(a, b);
  for (const key of VITAL_KEYS) {
    const delta = (a[key] ?? 0) + (b[key] ?? 0);
    if (delta !== 0) {
      merged[key] = delta;
    }
    const temp = b[TEMP_OF[key]] ?? a[TEMP_OF[key]];
    if (temp !== undefined) {
      merged[TEMP_OF[key]] = temp;
    }
  }
  return withConditions(
    merged,
    [
      ...without(a.addConditions, b.removeConditions),
      ...without(b.addConditions, a.removeConditions),
    ],
    [
      ...without(a.removeConditions, b.addConditions),
      ...without(b.removeConditions, a.addConditions),
    ],
  );
}

function clashes(delta = 0, next = 0, temp?: number): boolean {
  return delta !== 0 && (temp !== undefined || Math.sign(next) === -Math.sign(delta));
}

export function needsOwnRequest(earlier: VitalsDiff, later: VitalsDiff): boolean {
  return (
    VITAL_KEYS.some((key) => clashes(earlier[key], later[key], later[TEMP_OF[key]])) ||
    Object.entries(earlier.bars ?? {}).some(([id, delta]) =>
      clashes(delta, later.bars?.[id], later.tempBars?.[id]),
    )
  );
}

export function isEmptyVitalsDiff(diff: VitalsDiff): boolean {
  return Object.keys(diff).length === 0;
}

export function applyConditions(conditions: string[], diff: VitalsDiff): string[] {
  if (!diff.addConditions && !diff.removeConditions) {
    return conditions;
  }
  return without(unique([...conditions, ...(diff.addConditions ?? [])]), diff.removeConditions);
}

export function applyVitalsDiff(data: CharacterData, diff: VitalsDiff): CharacterData {
  const withTemps = VITAL_KEYS.reduce((next, key) => {
    const temp = diff[TEMP_OF[key]];
    return temp === undefined ? next : setTempVital(next, key, temp);
  }, data);
  const withDeltas = VITAL_KEYS.reduce(
    (next, key) => (diff[key] ? adjustVital(next, key, diff[key], null) : next),
    withTemps,
  );
  const conditions = applyConditions(withDeltas.conditions, diff);
  return conditions === withDeltas.conditions ? withDeltas : { ...withDeltas, conditions };
}

export function capHeals(
  data: CharacterData,
  diff: VitalsDiff,
  max: CharacterVitals | null,
): VitalsDiff {
  const capped: VitalsDiff = { ...diff };
  for (const key of VITAL_KEYS) {
    const delta = diff[key];
    const kept =
      delta && delta > 0 && max ? Math.min(delta, Math.max(0, max[key] - data.vitals[key])) : delta;
    if (kept) {
      capped[key] = kept;
    } else {
      delete capped[key];
    }
  }
  return capped;
}

export function vitalsChange(before: CharacterData, after: CharacterData): VitalsDiff {
  const change: VitalsDiff = {};
  for (const key of VITAL_KEYS) {
    const delta = after.vitals[key] - before.vitals[key];
    if (delta !== 0) {
      change[key] = delta;
    }
  }
  return change;
}

export interface SheetVitals {
  vitals: object;
  tempVitals: object;
  conditions: string[];
}

export function withVitalsFrom<T extends SheetVitals>(local: T, source: T): T {
  return {
    ...local,
    vitals: source.vitals,
    tempVitals: source.tempVitals,
    conditions: source.conditions,
  };
}
