import { afterEach, describe, expect, it, vi } from "vitest";
import { rollDice, rollFromRecord } from "@/utils/dice/dice";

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
});

describe("rollFromRecord", () => {
  it("shows a roll the server kept as the readout expects it", () => {
    const roll = rollFromRecord({
      id: "r1",
      characterId: "c1",
      characterName: "Vicente",
      campaignId: null,
      label: "Luta",
      sides: 20,
      modifier: 5,
      mode: "keep-highest",
      rolls: [4, 17, 9],
      total: 22,
      createdAt: "2026-11-17T19:05:09Z",
    });
    expect(roll).toMatchObject({
      id: "r1",
      die: "d20",
      count: 3,
      modifier: 5,
      total: 22,
      label: "Luta",
    });
    expect(roll.timestamp).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });
});
