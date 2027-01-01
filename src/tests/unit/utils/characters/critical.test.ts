import { describe, expect, it } from "vitest";
import { criticalDamageRoll } from "@/utils/characters/sheet";
import type { SheetAttack } from "@/types/character";

const knife: SheetAttack = {
  id: "atk-1",
  name: "Faca",
  bonus: 0,
  damage: "1d4+1",
  notes: "",
  critical: 19,
  multiplier: 3,
  damageAttribute: "for",
};

describe("crítico", () => {
  it("multiplica só os dados do dano", () => {
    const roll = criticalDamageRoll(knife, { agi: 1, for: 2, int: 1, pre: 1, vig: 1 });
    expect(roll).toMatchObject({ count: 3, sides: 4, modifier: 3, mode: "sum" });
  });
});
