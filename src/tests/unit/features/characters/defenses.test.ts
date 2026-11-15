import { describe, expect, it } from "vitest";
import { emptyCharacterData } from "@/utils/character/normalize";
import type { InventoryItem } from "@/types/character";
import { defense, dodge } from "@/utils/characters/defenses";

const vest: InventoryItem = {
  uid: "colete",
  source: { kind: "free" },
  name: "Colete",
  slots: 2,
  quantity: 1,
  category: "1",
  notes: "",
  equipped: true,
  kind: "protecao",
  defense: 5,
  upgrades: [
    {
      name: "Cinética",
      description: "concedendo +2 em Defesa e resistência a dano 2 (para proteção leve).",
    },
    { name: "Profética", description: "Você recebe resistência a Conhecimento 10 e pode." },
  ],
};

function agent(items: InventoryItem[]) {
  const data = emptyCharacterData();
  return {
    ...data,
    attributes: { ...data.attributes, agi: 2 },
    skills: { reflexos: { trained: 5, other: 0 } },
    inventory: { ...data.inventory, items },
  };
}

describe("defenses read only what the sheet carries", () => {
  it("adds worn protection and the Defense its curses grant", () => {
    expect(defense(agent([vest]))).toBe(10 + 2 + 5 + 2);
    expect(dodge(agent([vest]))).toBe(19 + 5);
    expect(defense(agent([{ ...vest, equipped: false }]))).toBe(12);
  });
});
