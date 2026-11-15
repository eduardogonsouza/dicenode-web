import { describe, expect, it } from "vitest";
import { skills } from "@/utils/ordem/skills";
import { creatureSkillTest, skillIsActive } from "@/utils/archive/creatureRolls";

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
});
