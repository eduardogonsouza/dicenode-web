import { describe, expect, it } from "vitest";
import { nextCreatureName } from "@/utils/tabletop/model/creatureNames";

describe("nextCreatureName", () => {
  it("starts at Criatura 1", () => {
    expect(nextCreatureName([], 0)).toBe("Criatura 1");
  });

  it("skips to highest plus one", () => {
    expect(nextCreatureName(["Criatura 1", "Criatura 7", "Criatura 3"], 0)).toBe("Criatura 8");
  });

  it("counts requests in flight", () => {
    expect(nextCreatureName(["Criatura 2"], 2)).toBe("Criatura 5");
  });

  it("ignores other names", () => {
    expect(nextCreatureName(["Aparição", "Criatura 9b", "Minha Criatura 4", "Criatura 2"], 0)).toBe(
      "Criatura 3",
    );
  });
});
