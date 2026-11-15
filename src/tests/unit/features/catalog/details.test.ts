import { describe, expect, it } from "vitest";
import { parseRitualVersion } from "@/utils/catalog/details";

describe("parseRitualVersion", () => {
  it("splits name, extra cost, effect and the circle it needs", () => {
    expect(parseRitualVersion("Discente (+2 PE): cura de 5d8+5 PV. Requer 2º círculo.")).toEqual({
      name: "Discente",
      cost: "+2 PE",
      effect: "cura de 5d8+5 PV.",
      requirement: "Requer 2º círculo",
    });
    expect(
      parseRitualVersion("Verdadeiro (+5 PE): três modificações. Requer 3º círculo e afinidade.")
        ?.requirement,
    ).toBe("Requer 3º círculo e afinidade");
  });
});
