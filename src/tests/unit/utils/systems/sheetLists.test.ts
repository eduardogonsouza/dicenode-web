import { describe, expect, it } from "vitest";
import { normalizeSurvivalSheet, survivalVersion } from "@/utils/systems/survival/schema";

describe("listas novas da ficha", () => {
  it("ficha antiga abre igual e continua na versão 1", () => {
    const { data, readOnly } = normalizeSurvivalSheet({
      v: 1,
      weapons: [{ id: "a", name: "Faca" }],
    });
    expect(readOnly).toBe(false);
    expect(data).toMatchObject({ v: 1, talents: [], gear: [] });
    expect(data.weapons[0]).toMatchObject({ range: "", text: "" });
  });

  it("ficha com talento grava na versão 2, e volta à 1 sem ele", () => {
    const raw = { v: 1, talents: [{ id: "t", name: "Mão firme", text: "" }] };
    const { data } = normalizeSurvivalSheet(raw);
    expect(data.v).toBe(2);
    expect(survivalVersion({ ...data, talents: [] })).toBe(1);
  });
});
