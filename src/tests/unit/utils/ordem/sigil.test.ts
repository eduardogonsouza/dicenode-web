import { describe, expect, it } from "vitest";
import { homebrewData, homebrewValues } from "@/utils/campaigns/homebrew/homebrew";
import { marksOf } from "@/utils/ordem/marks";
import { sigilOf, symbolKey, symbolSource } from "@/utils/ordem/sigil";

describe("símbolo do ritual", () => {
  it("é sempre o mesmo para o mesmo nome e elemento", () => {
    expect(sigilOf("Descarnar", "sangue")).toEqual(sigilOf("Descarnar", "sangue"));
  });

  it("muda com o nome e com o elemento", () => {
    const blood = sigilOf("Descarnar", "sangue");
    expect(sigilOf("Hemofagia", "sangue")).not.toEqual(blood);
    expect(sigilOf("Descarnar", "morte")).not.toEqual(blood);
  });

  it("escolhido no homebrew volta igual ao reabrir, e some ao voltar para o automático", () => {
    const symbol = symbolKey("Vínculo: de Sangue", "sangue");
    expect(symbolSource(symbol)).toEqual({ name: "Vínculo: de Sangue", element: "sangue" });

    const entryOf = (values: Parameters<typeof homebrewData>[0]) => ({
      ...homebrewData(values),
      id: "1",
      ownerId: null,
      campaignId: "c1",
      slug: "eco",
      source: "campanha",
    });
    const chosen = entryOf({ variant: "ritual", name: "Eco", element: "morte", symbol });
    const reopened = homebrewValues(chosen);
    expect(reopened.symbol).toBe(symbol);
    expect(entryOf({ ...reopened, symbol: "" }).data).not.toHaveProperty("symbol");
  });

  it("tem rabiscos válidos em todo elemento", () => {
    for (const element of ["sangue", "morte", "conhecimento", "energia", "medo", "varia"]) {
      expect(marksOf("Véu Cinza", element)).toMatch(/^M[-\d. MQZ]+Z$/);
    }
  });

  it("desenha também sem elemento ou com elemento variável", () => {
    for (const element of [null, "", "varia"]) {
      const { bold, fine } = sigilOf("Amaldiçoar Arma", element);
      expect(bold + fine).not.toMatch(/NaN|undefined/);
      expect(bold).toMatch(/^M/);
    }
  });
});
