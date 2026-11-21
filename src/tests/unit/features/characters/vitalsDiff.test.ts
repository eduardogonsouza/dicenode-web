import { describe, expect, it } from "vitest";
import { emptyCharacterData } from "@/utils/characters/normalize";
import {
  applyVitalsDiff,
  capHeals,
  mergeVitalsDiff,
  needsOwnRequest,
} from "@/utils/characters/vitalsDiff";

const sheet = (pv: number, tempPv = 0, conditions: string[] = []) => {
  const data = emptyCharacterData();
  return {
    ...data,
    conditions,
    vitals: { ...data.vitals, pv },
    tempVitals: { ...data.tempVitals, pv: tempPv },
  };
};

describe("mergeVitalsDiff", () => {
  it("sums deltas", () => {
    expect(mergeVitalsDiff({ pv: -5, pe: 1 }, { pv: -2, san: 3 })).toEqual({
      pv: -7,
      pe: 1,
      san: 3,
    });
  });

  it("last temp wins", () => {
    expect(mergeVitalsDiff({ tempPv: 2, tempPe: 1 }, { tempPv: 5 })).toEqual({
      tempPv: 5,
      tempPe: 1,
    });
  });

  it("add then remove cancels", () => {
    expect(
      mergeVitalsDiff({ addConditions: ["abalado"] }, { removeConditions: ["abalado"] }),
    ).toEqual({});
    expect(
      mergeVitalsDiff({ removeConditions: ["cego"] }, { addConditions: ["cego", "lento"] }),
    ).toEqual({ addConditions: ["lento"] });
  });
});

describe("needsOwnRequest", () => {
  it("keeps a temp set after damage out of the same request", () => {
    expect(needsOwnRequest({ pv: -3 }, { tempPv: 5 })).toBe(true);
    expect(needsOwnRequest({ tempPv: 5 }, { pv: -3 })).toBe(false);
  });

  it("keeps a heal after damage out of the same request", () => {
    expect(needsOwnRequest({ pv: -3 }, { pv: 2 })).toBe(true);
    expect(needsOwnRequest({ pv: -3 }, { pv: -2, pe: 4 })).toBe(false);
  });
});

describe("applyVitalsDiff", () => {
  it("sets temp first, then lets temp absorb damage", () => {
    const next = applyVitalsDiff(sheet(10), { tempPv: 3, pv: -5 });
    expect(next.vitals.pv).toBe(8);
    expect(next.tempVitals.pv).toBe(0);
  });

  it("never goes below zero and drops removed conditions", () => {
    const next = applyVitalsDiff(sheet(2, 0, ["cego"]), {
      pv: -9,
      addConditions: ["abalado", "cego"],
      removeConditions: ["cego"],
    });
    expect(next.vitals.pv).toBe(0);
    expect(next.conditions).toEqual(["abalado"]);
  });
});

describe("capHeals", () => {
  it("limits a heal to what is left below the max and drops what becomes zero", () => {
    const max = { pv: 10, pe: 4, san: 8, pd: 0 };
    expect(capHeals(sheet(9), { pv: 5, pe: -1 }, max)).toEqual({ pv: 1, pe: -1 });
    expect(capHeals(sheet(10), { pv: 5 }, max)).toEqual({});
    expect(capHeals(sheet(9), { pv: 5 }, null)).toEqual({ pv: 5 });
  });
});
