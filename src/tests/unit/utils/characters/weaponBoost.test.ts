import { describe, expect, it } from "vitest";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { weaponEffect, withBoost, withoutSpentBoosts } from "@/utils/characters/weaponBoost";

const { data } = normalizeCharacter({
  attributes: { agi: 1, for: 2, int: 1, pre: 1, vig: 1 },
  attacks: [
    { id: "faca", name: "Faca", bonus: 1, damage: "1d4+1", critical: 19, multiplier: 2 },
    { id: "taco", name: "Taco", bonus: 0, damage: "1d8", critical: 20, multiplier: 2 },
  ],
});
const boost = { name: "Arma Atroz", threat: 2, multiplier: 1, bonus: 5, damage: "1d6+2" };
const boosted = withBoost(data, { attackIds: ["faca"], boost });
const attackOf = (sheet: typeof data, id: string) => {
  const attack = sheet.attacks.find((entry) => entry.id === id);
  if (!attack) throw new Error(id);
  return attack;
};

describe("efeito de habilidade numa arma", () => {
  it("depois do ataque sai só o efeito que valia para um ataque", () => {
    const aim = weaponEffect("Pode gastar 1 PE para +2 na margem de ameaça do próximo ataque.");
    const secret = "Ao atacar com ela, pode gastar 2 PE. Destruidor: +1 no multiplicador.";
    const cursed = "A arma causa +1d8 de dano de Morte. Ao atacar, pode gastar 2 PE.";
    expect(aim).toMatchObject({ threat: 2, once: true });
    expect(weaponEffect(secret)).toMatchObject({ multiplier: 1, once: true });
    expect(weaponEffect(cursed)).not.toHaveProperty("once");
    if (!aim) throw new Error("sem efeito");
    const both = withBoost(boosted, {
      attackIds: ["faca", "taco"],
      boost: { name: "Disparo Letal", ...aim },
    });
    const saved = normalizeCharacter(JSON.parse(JSON.stringify(both))).data;
    const after = withoutSpentBoosts(saved, attackOf(saved, "faca"));
    expect(attackOf(after, "faca").boosts).toEqual([boost]);
    expect(attackOf(after, "taco").boosts).toHaveLength(1);
  });
});
