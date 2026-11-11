import { describe, expect, it } from "vitest";
import { clampNumber, readNumber, withinBounds } from "./numberDraft";

describe("readNumber", () => {
  it("lê inteiros, negativos e vírgula decimal", () => {
    expect(readNumber("23")).toBe(23);
    expect(readNumber(" -4 ")).toBe(-4);
    expect(readNumber("1,5")).toBe(1.5);
  });

  it("campo vazio ou inválido não vira zero", () => {
    expect(readNumber("")).toBeNull();
    expect(readNumber("   ")).toBeNull();
    expect(readNumber("abc")).toBeNull();
  });
});

describe("clampNumber", () => {
  it("prende nos limites dados", () => {
    expect(clampNumber(150, { min: 0, max: 99 })).toBe(99);
    expect(clampNumber(-3, { min: 0 })).toBe(0);
    expect(clampNumber(7, {})).toBe(7);
  });

  it("diz se o valor já está dentro", () => {
    expect(withinBounds(5, { min: 5, max: 99 })).toBe(true);
    expect(withinBounds(1, { min: 5 })).toBe(false);
  });
});
