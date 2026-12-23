import { describe, expect, it } from "vitest";
import { criticalDamageRoll, isCritical } from "@/utils/characters/sheet";
import type { SheetAttack } from "@/types/character";
import type { RollResult } from "@/types/dice";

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

const test = (rolls: number[], total: number, modifier = 5): RollResult => ({
  id: "roll-1",
  die: "d20",
  sides: 20,
  count: rolls.length,
  modifier,
  rolls,
  total,
  timestamp: "",
});

describe("crítico", () => {
  it("vale o dado mantido, não o total", () => {
    expect(isCritical(test([19, 4], 24), 19)).toBe(true);
    expect(isCritical(test([18, 4], 23), 19)).toBe(false);
  });

  it("com atributo 0 vale o menor dado", () => {
    expect(isCritical(test([20, 3], 8), 19)).toBe(false);
  });

  it("multiplica só os dados do dano", () => {
    const roll = criticalDamageRoll(knife, { agi: 1, for: 2, int: 1, pre: 1, vig: 1 });
    expect(roll).toMatchObject({ count: 3, sides: 4, modifier: 3, mode: "sum" });
  });

  it("multiplica todos os dados de um dano com dois tipos", () => {
    const roll = criticalDamageRoll({ ...knife, damage: "1d4+2d6+1" });
    expect(roll).toMatchObject({
      count: 3,
      extra: [{ count: 6, sides: 6 }],
      modifier: 1,
      label: "Faca · 3d4+6d6+1 (dados ×3)",
    });
  });
});
