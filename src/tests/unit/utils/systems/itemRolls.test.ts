import { describe, expect, it } from "vitest";
import { MAX_ITEM_ROLLS } from "@/utils/systems/free/schema";
import { readItemRolls } from "@/utils/systems/free/itemRolls";

describe("rolagens de um item da ficha Livre", () => {
  it("recusa dados que não dá para rolar e linhas demais", () => {
    expect(readItemRolls("Canhão: muitos", "Nave")).toBeNull();
    expect(readItemRolls("1d6\n".repeat(MAX_ITEM_ROLLS + 1), "Nave")).toBeNull();
  });
});
