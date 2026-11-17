import { describe, expect, it } from "vitest";
import { emptyCharacterData } from "@/utils/character/normalize";
import { mobileParts } from "@/utils/characters/sheetParts";

describe("mobile sheet bar", () => {
  it("puts combat on the bar for most classes", () => {
    const data = { ...emptyCharacterData(), klass: { id: "combatente", label: "Combatente" } };
    expect(mobileParts(data)).toEqual({
      bar: ["combate", "habilidades"],
      more: ["rituais", "inventario", "descricao"],
    });
  });

  it("swaps combat for rituals when the agent is an occultist", () => {
    const data = { ...emptyCharacterData(), klass: { id: "ocultista", label: "Ocultista" } };
    expect(mobileParts(data)).toEqual({
      bar: ["rituais", "habilidades"],
      more: ["combate", "inventario", "descricao"],
    });
  });
});
