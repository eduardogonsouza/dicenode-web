import { describe, expect, it } from "vitest";
import {
  applyGrants,
  attributePointsLeft,
  canRaiseAttribute,
  effortLimitForNex,
  vitalTotal,
} from "./rules";
import { breakBullets } from "./catalog";
import type { NexRow } from "@/types/ordem";

const levels: NexRow[] = [
  { nex: 5, level: 1, effortLimit: 1 },
  { nex: 10, level: 2, effortLimit: 2 },
  { nex: 15, level: 3, effortLimit: 3 },
];

describe("Ordem Paranormal rules", () => {
  it("refunds a point for an attribute dropped to zero", () => {
    const attributes = { agi: 2, for: 1, int: 0, pre: 3, vig: 1 };
    expect(attributePointsLeft(attributes)).toBe(2);
    expect(canRaiseAttribute(attributes, "pre")).toBe(false);
    expect(canRaiseAttribute(attributes, "agi")).toBe(true);
  });

  it("grows vitals per NEX step with the attribute bonus", () => {
    const formula = { base: 20, perNex: 4, attribute: "vig" as const, attributeInGain: true };
    const attributes = { agi: 1, for: 1, int: 1, pre: 1, vig: 2 };
    expect(vitalTotal(formula, attributes, 5, levels)).toBe(22);
    expect(vitalTotal(formula, attributes, 15, levels)).toBe(34);
  });

  it("uses the effort limit of the next NEX row and caps at the last one", () => {
    expect(effortLimitForNex(levels, 12)).toBe(3);
    expect(effortLimitForNex(levels, 99)).toBe(3);
  });

  it("separates grants it can resolve from the ones it cannot", () => {
    const outcome = applyGrants(
      [
        { kind: "skill-trained", skill: "luta" },
        { kind: "skill-trained", skill: "voar" },
        { kind: "power", powerId: "conhecido" },
        { kind: "power", powerId: "desconhecido" },
      ],
      { powerIds: new Set(["conhecido"]), itemIds: new Set() },
    );
    expect(outcome.trained).toEqual(["luta"]);
    expect(outcome.powers).toEqual(["conhecido"]);
    expect(outcome.unresolved).toEqual(["voar", "desconhecido"]);
  });

  it("turns the book bullet marker into a line break", () => {
    expect(breakBullets("efeitos abaixo. b Amplo. O ataque. b Destruidor. Ok, b de bala.")).toBe(
      "efeitos abaixo.\n• Amplo. O ataque.\n• Destruidor. Ok, b de bala.",
    );
  });
});
