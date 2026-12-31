import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatExpression,
  ignoredDiceNote,
  keptDice,
  mergeRolls,
  parseDiceExpression,
  parseTypedDice,
  pushRoll,
  rollDice,
  splitRoll,
} from "@/utils/dice/dice";

afterEach(() => vi.restoreAllMocks());

const drawn = (...values: number[]) => {
  const draw = vi.spyOn(crypto, "getRandomValues");
  values.forEach((value) =>
    draw.mockImplementationOnce((target) => {
      (target as Uint32Array).fill(value);
      return target;
    }),
  );
};
const highestFace = () => drawn(5, 5, 7);

describe("ler dados escritos", () => {
  it.each([
    ["d20", { count: 1, sides: 20, modifier: 0 }],
    ["Garras (2d6 + 5 corte)", { count: 2, sides: 6, modifier: 5 }],
    ["2d6−1", { count: 2, sides: 6, modifier: -1 }],
    ["2d6+1d8", { count: 2, sides: 6, modifier: 0, extra: [{ count: 1, sides: 8 }] }],
    ["1d8+2+12d6+1", { count: 1, sides: 8, modifier: 3, extra: [{ count: 12, sides: 6 }] }],
    [
      "1d8 de corte + 1d6 de fogo",
      { count: 1, sides: 8, modifier: 0, extra: [{ count: 1, sides: 6 }] },
    ],
  ])("%s", (text, expected) => {
    expect(parseDiceExpression(text)).toEqual(expected);
  });

  it.each(["", "espada", "120d6", "2d6-1d4", "2d6+1d1000", "2d6+30d8", "2d6+5000", "0d6"])(
    "recusa em vez de rolar errado: %s",
    (text) => {
      expect(parseDiceExpression(text)).toBeNull();
    },
  );

  it.each([
    ["10d6 e metade se passar", "e metade se passar"],
    ["Garras 2d6", "Garras"],
    ["1d8+FOR", "+FOR"],
  ])("no campo digitado, recusa o que sobra: %s", (text, unread) => {
    expect(parseTypedDice(text)).toEqual({ expression: null, unread });
  });

  it("no campo digitado, aceita o tipo de dano", () => {
    expect(parseTypedDice("1d8 de corte + 1d6 de fogo")).toMatchObject({
      expression: { count: 1, sides: 8 },
      unread: "",
    });
  });

  it("na ficha, diz o que ficou de fora depois dos dados", () => {
    expect(ignoredDiceNote("10d6 e metade se passar")).toBe(" (sem contar “e metade se passar”)");
    expect(ignoredDiceNote("Garras (2d6 + 5 corte)")).toBe("");
  });

  it("escreve de volta todos os dados", () => {
    const expression = parseDiceExpression("2d6+3+1d8");
    expect(expression && formatExpression(expression)).toBe("2d6+1d8+3");
  });
});

describe("rolar dados de tipos diferentes", () => {
  const request = {
    sides: 6,
    count: 2,
    modifier: 3,
    extra: [{ count: 1, sides: 8 }],
    label: "Espada",
  };

  it("soma todos os dados e o bônus", () => {
    highestFace();
    const roll = rollDice({ ...request, mode: "sum" });
    expect(roll).toMatchObject({ rolls: [6, 6, 8], total: 23 });
    expect(keptDice(roll)).toEqual([true, true, true]);
  });

  it("no maior dado, vale o maior de cada tipo", () => {
    highestFace();
    const roll = rollDice(request);
    expect(roll.total).toBe(17);
    expect(keptDice(roll)).toEqual([true, false, true]);
  });

  it("sorteia de novo o valor que deixaria uma face mais provável", () => {
    drawn(2 ** 32 - 1, 2);
    expect(rollDice({ sides: 6 }).rolls).toEqual([3]);
  });

  it("rola um crítico com mais de 20 dados", () => {
    expect(rollDice({ sides: 6, count: 27, mode: "sum" }).rolls).toHaveLength(27);
  });

  it("guarda uma rolagem por tipo e mostra o total de todas", () => {
    const drawnForTheId = 0;
    drawn(5, 5, drawnForTheId, 7);
    const whole = { ...request, mode: "sum" as const };
    const parts = splitRoll(whole);
    expect(parts).toEqual([
      { sides: 6, count: 2, modifier: 3, mode: "sum", label: "Espada · 2d6+3" },
      { sides: 8, count: 1, mode: "sum", label: "Espada · 1d8" },
    ]);
    expect(mergeRolls(whole, parts.map(rollDice))).toMatchObject({
      label: "Espada",
      rolls: [6, 6, 8],
      modifier: 3,
      total: 23,
    });
    expect(splitRoll({ sides: 20, count: 1 })).toEqual([{ sides: 20, count: 1 }]);
  });
});

describe("dados que contam acertos", () => {
  const counted = (rolls: number[], mode: "count-sixes" | "count-ones", riskDice = 0) => ({
    id: "roll-1",
    die: "d6" as const,
    sides: 6,
    count: rolls.length,
    modifier: 0,
    rolls,
    total: rolls.filter((value) => value === (mode === "count-sixes" ? 6 : 1)).length,
    timestamp: "20:00:00",
    mode,
    riskDice,
  });

  it("conta os 6 ou os 1 e marca só eles", () => {
    const test = rollDice({ sides: 6, count: 20, mode: "count-sixes", riskDice: 7 });
    expect(test.total).toBe(test.rolls.filter((value) => value === 6).length);
    expect(test).toMatchObject({ mode: "count-sixes", riskDice: 7 });
    expect(keptDice(counted([6, 1, 3, 6], "count-sixes"))).toEqual([true, false, false, true]);
    expect(keptDice(counted([6, 1, 3, 1], "count-ones"))).toEqual([false, true, false, true]);
    expect(keptDice(counted([2, 3], "count-sixes"))).toEqual([false, false]);
  });

  it("forçar não mexe nos 6 nem nos 1 de Tensão", () => {
    const roll = counted([6, 1, 3, 1, 6, 2], "count-sixes", 3);
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const pushed = pushRoll(roll, 1);
      expect(pushed.rolls).toHaveLength(7);
      expect([pushed.rolls[0], pushed.rolls[3], pushed.rolls[4]]).toEqual([6, 1, 6]);
      expect(pushed.total).toBe(pushed.rolls.filter((value) => value === 6).length);
      expect(pushed).toMatchObject({ riskDice: 4, count: 7, pushedFrom: "roll-1" });
    }
    expect(pushRoll(roll, 0).rolls).toHaveLength(6);
  });
});
