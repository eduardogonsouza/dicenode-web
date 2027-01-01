import { describe, expect, it } from "vitest";
import { normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { freeVersion, newFreeSheet, normalizeFreeSheet } from "@/utils/systems/free/schema";
import { normalizeSurvivalSheet, survivalVersion } from "@/utils/systems/survival/schema";

describe("listas novas da ficha", () => {
  it("ficha antiga abre igual e continua na versão 1", () => {
    const { data, readOnly } = normalizeSurvivalSheet({
      v: 1,
      weapons: [{ id: "a", name: "Faca" }],
    });
    expect(readOnly).toBe(false);
    expect(data).toMatchObject({ v: 1, talents: [], gear: [] });
    expect(data.weapons[0]).toMatchObject({ range: "", text: "" });
  });

  it("ficha com talento grava na versão 2, e volta à 1 sem ele", () => {
    const raw = { v: 1, talents: [{ id: "t", name: "Mão firme", text: "" }] };
    const { data } = normalizeSurvivalSheet(raw);
    expect(data.v).toBe(2);
    expect(survivalVersion({ ...data, talents: [] })).toBe(1);
  });

  it("arma com alcance ou texto do livro também sobe a versão", () => {
    const weapon = { id: "a", name: "Arco", range: "Longo" };
    expect(normalizeSurvivalSheet({ weapons: [weapon] }).data.v).toBe(2);
  });

  it("ficha livre guarda item com rolagem", () => {
    const items = [
      { id: "i", name: "Nave", text: "Voa", rolls: [{ name: "Canhão", dice: "2d6+1" }] },
    ];
    const { data } = normalizeFreeSheet({ v: 1, items });
    expect(data.v).toBe(2);
    expect(data.items[0]).toMatchObject({ quantity: 1, rolls: [{ dice: "2d6+1" }] });
    expect(freeVersion(newFreeSheet())).toBe(1);
  });

  it("leitor de barras lê a ficha livre na versão 2", () => {
    const { readOnly, data } = normalizeBlockSheet({
      v: 2,
      bars: [{ id: "vida", name: "Vida", max: 9 }],
    });
    expect(readOnly).toBe(false);
    expect(data.bars[0]?.max).toBe(9);
  });

  it("versão 3 continua só leitura", () => {
    expect(normalizeSurvivalSheet({ v: 3 }).readOnly).toBe(true);
  });
});
