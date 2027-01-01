import { describe, expect, it } from "vitest";
import { readAttacks } from "@/utils/archive/creatureData";
import { attackTest, criticalDamageRoll } from "@/utils/characters/sheet";

describe("ataque da criatura", () => {
  it("ataque antigo, só com bônus e dano, rola igual a antes", () => {
    const [old] = readAttacks({ attacks: [{ id: "a", name: "Garra", bonus: 5, damage: "1d8+3" }] });
    expect(attackTest(old!)).toMatchObject({ count: 1, modifier: 5, mode: "keep-highest" });
    expect(criticalDamageRoll(old!)).toMatchObject({ count: 2, sides: 8, modifier: 3 });
  });
});
