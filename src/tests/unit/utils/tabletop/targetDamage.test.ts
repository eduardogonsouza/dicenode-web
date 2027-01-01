import { describe, expect, it } from "vitest";
import { damageTaken } from "@/utils/tabletop/model/targetDamage";

describe("dano no alvo", () => {
  it("tira a metade antes da resistência e nunca cura", () => {
    expect(damageTaken(14, "inteiro", 5)).toBe(9);
    expect(damageTaken(25, "metade", 2)).toBe(10);
    expect(damageTaken(4, "metade", 5)).toBe(0);
    expect(damageTaken(14, "nada", 0)).toBe(0);
  });
});
