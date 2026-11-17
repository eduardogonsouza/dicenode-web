import { describe, expect, it } from "vitest";
import { matchesCost, powerCost } from "@/utils/catalog/powerCost";

const amountOf = (text: string) => powerCost([text])?.amount;

describe("powerCost", () => {
  it("reads the PE spent in the text", () => {
    expect(powerCost(["Em teste de Intelecto, pode gastar 2 PE para +5 nesse teste."])).toEqual({
      amount: 2,
      unit: "PE",
    });
    expect(amountOf("pode gastar 10 minutos e 2 PE para substituir")).toBe(2);
    expect(amountOf("pode gastar uma ação de movimento e 2 PE para motivar")).toBe(2);
    expect(amountOf("Uma vez por investigação, gasta 5 PE: aumenta")).toBe(5);
    expect(amountOf("pode pagar 1 PE para")).toBe(1);
    expect(amountOf("Ao lançar um ritual, pode gastar +2 PE para")).toBe(2);
    expect(powerCost(["Pode gastar 1 PD para"])).toEqual({ amount: 1, unit: "PD" });
  });
});

describe("matchesCost", () => {
  const two = { amount: 2, unit: "PE" } as const;
  const three = { amount: 3, unit: "PE" } as const;
  const variable = { amount: null, unit: "PE" } as const;

  it("keeps costs up to the limit, variable ones included", () => {
    const upToTwo = { kind: "max", max: 2 } as const;
    expect(matchesCost({ amount: 1, unit: "PE" }, upToTwo)).toBe(true);
    expect(matchesCost(two, upToTwo)).toBe(true);
    expect(matchesCost(three, upToTwo)).toBe(false);
    expect(matchesCost(null, upToTwo)).toBe(false);
    expect(matchesCost(variable, upToTwo)).toBe(true);
  });

  it("reads the cost from a description written in the rich editor", () => {
    const doc = JSON.stringify([
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Você pode gastar ", styles: {} },
          { type: "text", text: "2 PE", styles: { bold: true } },
          { type: "text", text: " para atacar de novo.", styles: {} },
        ],
      },
    ]);
    expect(powerCost([doc])).toEqual({ amount: 2, unit: "PE" });
  });
});
