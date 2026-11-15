import { describe, expect, it } from "vitest";
import { searchBy, snippetOf, type Piece } from "@/utils/search";

const items = [
  { name: "Ação de Combate", group: "Regras" },
  { name: "Zumbi de Sangue", group: "Sangue" },
  { name: "Espectro", group: "Morte" },
];

describe("searchBy", () => {
  it("ignores accents and case and needs every word", () => {
    expect(searchBy(items, "acao", ["name"]).map((item) => item.name)).toEqual(["Ação de Combate"]);
    expect(searchBy(items, "sangue zumbi", ["name", "group"]).map((item) => item.name)).toEqual([
      "Zumbi de Sangue",
    ]);
    expect(searchBy(items, "zumbi morte", ["name", "group"])).toEqual([]);
  });
});

const joined = (pieces: Piece[] | null) => pieces?.map((piece) => piece.text).join("") ?? "";
const hits = (pieces: Piece[] | null) =>
  pieces?.filter((piece) => piece.hit).map((piece) => piece.text) ?? [];

describe("snippetOf", () => {
  it("shows the text that matched with the word marked", () => {
    const pieces = snippetOf(
      ["Sem nada.", "O alvo brilha sem gerar calor e a luz é quente."],
      ["quente"],
    );
    expect(joined(pieces)).toBe("O alvo brilha sem gerar calor e a luz é quente.");
    expect(hits(pieces)).toEqual(["quente"]);
  });
});
