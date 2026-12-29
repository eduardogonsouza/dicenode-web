import { describe, expect, it } from "vitest";
import type { Reading } from "@/types/transfer";
import { overLimit, reviewRows, startingChoice } from "@/utils/transfer/review";

const ok = (name: string): Reading<object> => ({
  name,
  detail: "",
  draft: {},
  warnings: [],
  problem: null,
  imageName: null,
});
const broken: Reading<object> = { ...ok(""), draft: null, problem: "Sem nome" };

describe("prévia da importação", () => {
  it("desmarca o que já existe e trava o que tem problema", () => {
    const rows = reviewRows(
      [ok("A"), ok("B"), broken],
      (index) => index === 1,
      () => "none",
    );
    expect([...startingChoice(rows)]).toEqual([0]);
    expect(rows[1]?.exists).toBe(true);
  });

  it("avisa quando passa do limite do homebrew", () => {
    expect(overLimit("homebrew", 495, 5)).toBeNull();
    expect(overLimit("homebrew", 495, 6)).toBe("Cabem mais 5 nesta campanha. Desmarque 1.");
    expect(overLimit("homebrew", 500, 2)).toBe("Não cabe mais homebrew nesta campanha.");
    expect(overLimit("agentes", 900, 6)).toBeNull();
  });
});
