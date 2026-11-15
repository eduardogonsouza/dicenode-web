import { describe, expect, it } from "vitest";
import { canSetAttribute, vitalTotal } from "@/utils/ordem/rules";
import type { NexRow } from "@/types/ordem";

const levels: NexRow[] = [
  { nex: 5, level: 1, effortLimit: 1 },
  { nex: 10, level: 2, effortLimit: 2 },
  { nex: 15, level: 3, effortLimit: 3 },
];

describe("Ordem Paranormal rules", () => {
  it("canSetAttribute accepts 0 to 3 while points last", () => {
    const start = { agi: 1, for: 1, int: 1, pre: 1, vig: 1 };
    expect(canSetAttribute(start, "agi", 3)).toBe(true);
    expect(canSetAttribute(start, "agi", 4)).toBe(false);
    expect(canSetAttribute(start, "agi", -1)).toBe(false);
    expect(canSetAttribute(start, "agi", 1.5)).toBe(false);
    const spent = { agi: 3, for: 3, int: 1, pre: 1, vig: 1 };
    expect(canSetAttribute(spent, "int", 2)).toBe(false);
    expect(canSetAttribute(spent, "int", 0)).toBe(true);
    expect(canSetAttribute({ ...spent, int: 0 }, "pre", 2)).toBe(true);
  });

  it("grows vitals per NEX step with the attribute bonus", () => {
    const formula = { base: 20, perNex: 4, attribute: "vig" as const, attributeInGain: true };
    const attributes = { agi: 1, for: 1, int: 1, pre: 1, vig: 2 };
    expect(vitalTotal(formula, attributes, 5, levels)).toBe(22);
    expect(vitalTotal(formula, attributes, 15, levels)).toBe(34);
  });
});
