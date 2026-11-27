import { describe, expect, it } from "vitest";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { coverKey, coverScene } from "@/utils/campaigns/cover";

const document = normalizeTabletopDocument({
  activeSceneId: "a",
  playerSceneId: "b",
  scenes: [
    { id: "a", name: "Preparo", tokens: [{ id: "segredo", name: "Segredo", x: 10, y: 10 }] },
    {
      id: "b",
      name: "Estúdio",
      tokens: [
        { id: "bia", name: "Bia", x: 100, y: 100, hp: { current: 9, max: 9 } },
        { id: "oculto", name: "Oculto", x: 300, y: 300, visible: false },
      ],
    },
  ],
});

describe("cover scene", () => {
  it("usa a cena dos jogadores", () => {
    expect(coverScene(document).id).toBe("b");
  });

  it("tira da capa o que os jogadores não veem", () => {
    expect(coverScene(document).tokens.map((token) => token.id)).toEqual(["bia"]);
  });

  it("esconde o PV mesmo com Esconder PV desligado", () => {
    expect(coverScene(document).tokens[0]).not.toHaveProperty("hp");
  });

  it("coverKey não muda sem mudança na cena", () => {
    expect(coverKey(coverScene(document))).toBe(coverKey(coverScene(structuredClone(document))));
  });

  it("coverKey muda quando um token visível anda", () => {
    const moved = structuredClone(document);
    moved.scenes[1]!.tokens[0]!.x = 140;
    expect(coverKey(coverScene(moved))).not.toBe(coverKey(coverScene(document)));
  });

  it("coverKey não muda quando só um token oculto anda", () => {
    const moved = structuredClone(document);
    moved.scenes[1]!.tokens[1]!.x = 900;
    expect(coverKey(coverScene(moved))).toBe(coverKey(coverScene(document)));
  });
});
