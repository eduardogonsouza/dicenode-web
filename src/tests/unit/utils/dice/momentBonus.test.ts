import { expect, it } from "vitest";
import { planWithMomentBonus, withMomentBonus } from "@/utils/dice/momentBonus";

const test = { sides: 20, count: 3, mode: "keep-highest", modifier: 5, label: "Luta" } as const;
const damage = { sides: 6, count: 2, mode: "sum", modifier: 1, label: "Dano" } as const;

it("o bônus de momento soma no teste e aparece no nome", () => {
  const boosted = withMomentBonus(test, 2);
  expect(boosted.modifier).toBe(7);
  expect(boosted.label).toContain("Luta · momento");
});

it("o bônus de momento não mexe no dano", () => {
  expect(withMomentBonus(damage, 2)).toBe(damage);
  const plan = { title: "Faca", multiplier: 2, test, damage, critical: damage, threat: 19 };
  const boosted = planWithMomentBonus(plan, -5);
  expect(boosted.test.modifier).toBe(0);
  expect(boosted.damage).toBe(damage);
});

it("o nome com bônus cabe no limite da API", () => {
  expect(withMomentBonus({ ...test, label: "a".repeat(120) }, 2).label).toHaveLength(120);
});
