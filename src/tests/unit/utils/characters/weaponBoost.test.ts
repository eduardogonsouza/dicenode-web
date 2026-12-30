import { describe, expect, it } from "vitest";
import { attackPlan, criticalText, damageRoll, sheetAttackTest } from "@/utils/characters/sheet";
import { normalizeCharacter } from "@/utils/characters/normalize";
import {
  readBoostDamage,
  weaponEffect,
  withBoost,
  withBoostsFrom,
  withoutBoost,
  withoutSpentBoosts,
} from "@/utils/characters/weaponBoost";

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
  it("muda margem, multiplicador, teste e dano só da arma escolhida", () => {
    const knife = attackOf(boosted, "faca");
    expect(criticalText(knife)).toBe("17/x3");
    expect(sheetAttackTest(boosted, knife).modifier).toBe(6);
    expect(damageRoll(knife)).toMatchObject({
      count: 1,
      sides: 4,
      extra: [{ count: 1, sides: 6 }],
      modifier: 3,
    });
    expect(criticalText(attackOf(boosted, "taco"))).toBe("x2");
  });

  it("não multiplica no crítico o dano que veio da habilidade", () => {
    expect(attackPlan(boosted, attackOf(boosted, "faca")).critical).toMatchObject({
      count: 3,
      extra: [{ count: 1, sides: 6 }],
      modifier: 3,
    });
  });

  it("usar de novo não acumula, e tirar volta ao normal", () => {
    const twice = withBoost(boosted, { attackIds: ["faca"], boost });
    expect(attackOf(twice, "faca").boosts).toHaveLength(1);
    expect(criticalText(attackOf(withoutBoost(twice, "faca", boost.name), "faca"))).toBe("19/x2");
    const undone = withBoostsFrom(twice, ["faca"], data.attacks);
    expect(attackOf(undone, "faca").boosts).toEqual([]);
  });

  it("sobrevive à gravação da ficha", () => {
    const saved = normalizeCharacter(JSON.parse(JSON.stringify(boosted))).data;
    expect(attackOf(saved, "faca").boosts).toEqual([boost]);
  });

  it("lê o efeito no texto do livro e soma o da versão do ritual", () => {
    expect(weaponEffect("+2 na margem de ameaça de todos os ataques corpo a corpo.")).toEqual({
      threat: 2,
      multiplier: 0,
      bonus: 0,
      damage: "",
    });
    expect(weaponEffect("Aumenta a margem de crítico em 2.")).toMatchObject({ threat: 2 });
    const cruel = "A arma ganha +2 em testes de ataque e +1 na margem de ameaça.";
    expect(weaponEffect(cruel, "bônus de +5 em testes de ataque.")).toMatchObject({
      threat: 1,
      bonus: 5,
    });
    expect(
      weaponEffect("A arma causa +1d6 de dano do elemento.", "o bônus de dano vira +2d6."),
    ).toMatchObject({ damage: "2d6" });
  });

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

  it("não confunde bônus de teste com efeito em arma", () => {
    expect(weaponEffect("Ao atacar, gasta 2 PE para +5 no ataque ou dano.")).toBeNull();
    expect(weaponEffect("Recebe +1d20 em perícias.")).toBeNull();
  });

  it("aceita dano fixo ou em dados e recusa o que não entende", () => {
    expect(readBoostDamage("+5")).toEqual({ groups: [], modifier: 5 });
    expect(readBoostDamage("1d6")).toEqual({ groups: [{ count: 1, sides: 6 }], modifier: 0 });
    expect(readBoostDamage("muito")).toBeNull();
  });
});
