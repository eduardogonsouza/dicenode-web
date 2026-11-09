import { afterEach, describe, expect, it, vi } from "vitest";
import { parseActionsText } from "@/features/bestiary/attacks";
import { formatExpression, keptDice, parseDiceExpression, rollDice } from "./dice";

function mockRandom(values: number[]) {
  let call = 0;
  vi.spyOn(Math, "random").mockImplementation(() => values[call++ % values.length] ?? 0);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("rollDice", () => {
  it("keeps the highest die for an Ordem test", () => {
    mockRandom([0.05, 0.95, 0.5]);
    const roll = rollDice({ sides: 20, count: 3, modifier: 5 });
    expect(roll.rolls).toEqual([2, 20, 11]);
    expect(roll.total).toBe(25);
  });

  it("keeps the lowest die when the attribute is zero", () => {
    mockRandom([0.05, 0.95]);
    expect(rollDice({ sides: 20, count: 2, mode: "keep-lowest" }).total).toBe(2);
  });

  it("marks only the die that counted", () => {
    mockRandom([0.05, 0.95, 0.5]);
    expect(keptDice(rollDice({ sides: 20, count: 3, modifier: 4 }))).toEqual([false, true, false]);
    mockRandom([0.05, 0.95]);
    expect(keptDice(rollDice({ sides: 20, count: 2, mode: "keep-lowest" }))).toEqual([true, false]);
    mockRandom([0.05, 0.95]);
    expect(keptDice(rollDice({ sides: 6, count: 2, mode: "sum" }))).toEqual([true, true]);
  });

  it("sums every die for damage", () => {
    mockRandom([0.05, 0.95, 0.5]);
    expect(rollDice({ sides: 20, count: 3, modifier: -2, mode: "sum" }).total).toBe(31);
  });

  it("keeps the number of dice and the faces in range", () => {
    const roll = rollDice({ sides: 1, count: 99 });
    expect(roll.count).toBe(20);
    expect(roll.sides).toBe(2);
    expect(roll.rolls).toHaveLength(20);
  });
});

describe("dice expressions", () => {
  it("reads the first expression out of free text", () => {
    expect(parseDiceExpression("Garras. +12 (2d6+4 corte).")).toEqual({
      count: 2,
      sides: 6,
      modifier: 4,
    });
    expect(parseDiceExpression("d20")).toEqual({ count: 1, sides: 20, modifier: 0 });
    expect(parseDiceExpression("1d8 - 1")).toEqual({ count: 1, sides: 8, modifier: -1 });
    expect(parseDiceExpression("3d1")).toBeNull();
    expect(parseDiceExpression("sem dados")).toBeNull();
  });

  it("formats with a typographic minus for display and ASCII for stored text", () => {
    const expression = { count: 2, sides: 6, modifier: -1 };
    expect(formatExpression(expression)).toBe("2d6−1");
    expect(formatExpression(expression, "-")).toBe("2d6-1");
  });

  it("turns legacy action text into attacks whose damage parses again", () => {
    const [bite] = parseActionsText("Mordida. +8 (1d10-2 perfuração).");
    expect(bite).toMatchObject({ name: "Mordida", bonus: 8, damage: "1d10-2" });
    expect(parseDiceExpression(bite?.damage ?? "")).toEqual({ count: 1, sides: 10, modifier: -2 });
  });
});
