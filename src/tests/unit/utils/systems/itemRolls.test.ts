import { describe, expect, it } from "vitest";
import { MAX_ITEM_ROLLS } from "@/utils/systems/free/schema";
import { readItemRolls, writeItemRolls } from "@/utils/systems/free/itemRolls";

describe("rolagens de um item da ficha Livre", () => {
  it("lê uma por linha e usa o nome do item quando a linha só tem dados", () => {
    expect(readItemRolls("Canhão: 2d6+1\n\n 1d20 ", "Nave")).toEqual([
      { name: "Canhão", dice: "2d6+1" },
      { name: "Nave", dice: "1d20" },
    ]);
    expect(readItemRolls("", "Nave")).toEqual([]);
  });

  it("devolve o mesmo texto que leu, até com dois-pontos no nome", () => {
    const rolls = [{ name: "Modo: turbo", dice: "3d6" }];
    expect(readItemRolls(writeItemRolls(rolls), "Nave")).toEqual(rolls);
  });

  it("recusa dados que não dá para rolar e linhas demais", () => {
    expect(readItemRolls("Canhão: muitos", "Nave")).toBeNull();
    expect(readItemRolls("1d6\n".repeat(MAX_ITEM_ROLLS + 1), "Nave")).toBeNull();
  });
});
