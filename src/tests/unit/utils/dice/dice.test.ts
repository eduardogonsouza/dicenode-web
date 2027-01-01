import { afterEach, describe, expect, it, vi } from "vitest";
import { parseDiceExpression } from "@/utils/dice/dice";

afterEach(() => vi.restoreAllMocks());

const UNREADABLE = ["", "espada", "120d6", "2d6-1d4", "2d6+1d1000", "2d6+30d8", "2d6+5000", "0d6"];

describe("ler dados escritos", () => {
  it("lê os dados escritos e recusa o que não dá para rolar", () => {
    const readable = [
      ["d20", { count: 1, sides: 20, modifier: 0 }],
      ["Garras (2d6 + 5 corte)", { count: 2, sides: 6, modifier: 5 }],
      ["2d6−1", { count: 2, sides: 6, modifier: -1 }],
      ["2d6+1d8", { count: 2, sides: 6, modifier: 0, extra: [{ count: 1, sides: 8 }] }],
      ["1d8+2+12d6+1", { count: 1, sides: 8, modifier: 3, extra: [{ count: 12, sides: 6 }] }],
      [
        "1d8 de corte + 1d6 de fogo",
        { count: 1, sides: 8, modifier: 0, extra: [{ count: 1, sides: 6 }] },
      ],
    ] as const;
    for (const [text, expected] of readable) {
      expect(parseDiceExpression(text), text).toEqual(expected);
    }
    for (const text of UNREADABLE) expect(parseDiceExpression(text), text).toBeNull();
  });
});
