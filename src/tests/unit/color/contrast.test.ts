import { describe, expect, it } from "vitest";
import { blend, contrastRatio } from "@/utils/color/contrast";

describe("contrastRatio", () => {
  it("vai de 1 a 21", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });

  it("não depende da ordem", () => {
    expect(contrastRatio("#d6c194", "#151412")).toBeCloseTo(contrastRatio("#151412", "#d6c194"), 5);
  });
});

describe("blend", () => {
  it("compõe a cor com alfa sobre o fundo", () => {
    expect(blend("#ffffff80", "#000000")).toBe("#808080");
    expect(blend("#d6c19400", "#151412")).toBe("#151412");
  });

  it("devolve a cor opaca como está", () => {
    expect(blend("#d6c194", "#000000")).toBe("#d6c194");
  });
});
