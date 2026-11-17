import { describe, expect, it } from "vitest";
import { emptyCharacterData } from "@/utils/character/normalize";
import type { InventoryItem } from "@/types/character";
import { defense, dodge, itemResistances } from "@/utils/characters/defenses";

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

  it("reads Defense and resistances written in the rich editor", () => {
    const description = JSON.stringify([
      {
        type: "paragraph",
        content: [
          { type: "text", text: "+3", styles: { bold: true } },
          { type: "text", text: " na Defesa e resistência a Sangue 4.", styles: {} },
        ],
      },
    ]);
    const rich = { ...vest, defense: 0, upgrades: [{ name: "Rúnica", description }] };
    expect(defense(agent([rich]))).toBe(10 + 2 + 3);
    expect(itemResistances(agent([rich]))).toEqual([
      { type: "Sangue", value: 4, source: "Rúnica, Colete" },
    ]);
  });
});
