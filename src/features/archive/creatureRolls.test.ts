import { describe, expect, it } from "vitest";
import { skills } from "@/features/ordem/skills";
import { creatureAttacks, creatureSkillTest, skillIsActive } from "./creatureRolls";

const luta = skills.find((skill) => skill.key === "luta");

describe("creature rolls", () => {
  it("rolls the attribute dice and keeps the best, plus the training", () => {
    if (!luta) {
      throw new Error("Luta saiu da lista de perícias");
    }
    const data = { for: 3, sk_luta_treino: 10, sk_luta_outros: 2 };
    expect(skillIsActive(data, luta)).toBe(true);
    expect(creatureSkillTest(data, luta)).toMatchObject({
      count: 3,
      mode: "keep-highest",
      modifier: 12,
    });
  });

  it("rolls two dice and keeps the worst when the attribute is zero", () => {
    if (!luta) {
      throw new Error("Luta saiu da lista de perícias");
    }
    expect(creatureSkillTest({ for: 0, sk_luta: true }, luta)).toMatchObject({
      count: 2,
      mode: "keep-lowest",
      modifier: 0,
    });
  });

  it("reads attacks from the old free-text actions", () => {
    expect(creatureAttacks({ acoes: "Garras. +12 (2d6+4 corte)." })).toMatchObject([
      { name: "Garras", bonus: 12, damage: "2d6+4" },
    ]);
  });
});
