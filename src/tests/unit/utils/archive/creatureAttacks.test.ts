import { describe, expect, it } from "vitest";
import { readAttacks, resolveAttacks } from "@/utils/archive/creatureData";
import { creatureText } from "@/utils/archive/creatureText";
import { attackTest, criticalDamageRoll } from "@/utils/characters/sheet";
import { readCreature } from "@/utils/transfer/bestiary";

describe("ataque da criatura", () => {
  it("lê do texto os dados do teste, o dano e o crítico do jeito do livro", () => {
    const [claw, tail] = resolveAttacks(
      {},
      "Garras: teste 4d20+15, dano 2d8+10 corte (19/x3).\nCauda. +12 (2d6+4 impacto).",
    ).attacks;
    expect(claw).toMatchObject({
      name: "Garras",
      dice: 4,
      bonus: 15,
      damage: "2d8+10",
      critical: 19,
      multiplier: 3,
    });
    expect(tail).toMatchObject({ name: "Cauda", dice: 1, bonus: 12, damage: "2d6+4" });
  });

  it("ataque antigo, só com bônus e dano, rola igual a antes", () => {
    const [old] = readAttacks({ attacks: [{ id: "a", name: "Garra", bonus: 5, damage: "1d8+3" }] });
    expect(attackTest(old!)).toMatchObject({ count: 1, modifier: 5, mode: "keep-highest" });
    expect(criticalDamageRoll(old!)).toMatchObject({ count: 2, sides: 8, modifier: 3 });
  });

  it("importa e copia o ataque completo", () => {
    const { draft, warnings } = readCreature({
      nome: "Vulto",
      ataques: [
        {
          nome: "Garra",
          dados: 2,
          bonus: 10,
          dano: "2d6+2",
          tipo: "Corte",
          critico: "19/x3",
          alcance: "Curto",
          extra: "1d6 morte",
          descricao: "Agarra.",
        },
      ],
    });
    expect(warnings).toEqual([]);
    expect(creatureText("Vulto", draft!.data)).toContain(
      "- Garra: 2d20+10, dano 2d6+2 Corte, crítico 19/x3, extra 1d6 morte, alcance curto, Agarra.",
    );
  });
});
