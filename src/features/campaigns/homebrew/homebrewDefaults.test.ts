import { describe, expect, it } from "vitest";
import { VARIANT_KEY } from "@/features/characters/createdValues";
import { homebrewData } from "./homebrew";
import { startingValues } from "./homebrewDefaults";

describe("startingValues", () => {
  it("fills a new weapon with playable defaults and keeps what was given", () => {
    const values = startingValues("weapon", { name: "Lança de osso" });
    expect(values).toMatchObject({
      [VARIANT_KEY]: "weapon",
      name: "Lança de osso",
      damage: "1d6",
      critical: "20",
      multiplier: "2",
    });
    expect(homebrewData(values).data).toMatchObject({ damage: "1d6", critical: "20/x2" });
  });

  it("starts a protection with defense and keeps the copied values over the defaults", () => {
    expect(startingValues("item", { [VARIANT_KEY]: "protecao" })).toMatchObject({
      [VARIANT_KEY]: "protecao",
      defense: "5",
    });
    expect(startingValues("weapon", { damage: "1d4" }).damage).toBe("1d4");
  });

  it("gives rituals an element and a circle", () => {
    expect(startingValues("ritual", {})).toMatchObject({ element: "conhecimento", circle: "1" });
  });
});
