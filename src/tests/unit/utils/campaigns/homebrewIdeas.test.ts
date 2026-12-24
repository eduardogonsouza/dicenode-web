import { describe, expect, it } from "vitest";
import { campaignIdeas, type IdeaSources } from "@/utils/campaigns/homebrew/ideas";

const SOURCES: IdeaSources = {
  creatures: [
    { name: "Enxame de Traças", element: "medo" },
    { name: "Vigia sem Rosto", element: "" },
  ],
  agents: [{ name: "Guilhermina Vasconcelos", classId: "ocultista", resource: "pe-san" }],
  campaign: "A Vigília",
  resource: null,
};

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const rounds = (sources: IdeaSources) =>
  Array.from({ length: 60 }, (_, index) => campaignIdeas(sources, seeded(index + 1)));

describe("ideias da campanha", () => {
  it("nunca repete uma ideia na mesma rodada", () => {
    for (const ideas of rounds(SOURCES)) {
      expect(new Set(ideas.map((idea) => idea.name)).size).toBe(3);
    }
  });

  it("só fala de quem existe", () => {
    const reasons = new Set(
      rounds(SOURCES)
        .flat()
        .map((idea) => idea.why),
    );
    expect([...reasons].sort()).toEqual([
      "Inspirada em Enxame de Traças",
      "Inspirada em Vigia sem Rosto",
      "Inspirada na história da campanha",
      "Pensada para Guilhermina",
    ]);
  });

  it("sem criatura nem agente, sobra a ideia da campanha", () => {
    const [ideas] = rounds({ ...SOURCES, creatures: [], agents: [] });
    expect(ideas?.map((idea) => idea.name)).toEqual(["Morador Antigo"]);
  });

  it("com PD, nenhum texto fala de PE nem de sanidade", () => {
    const texts = rounds({ ...SOURCES, resource: "pd" })
      .flat()
      .map((idea) => idea.text);
    expect(texts.some((text) => text.includes("5 PD"))).toBe(true);
    expect(texts.filter((text) => /\bPE\b|sanidade/i.test(text))).toEqual([]);
  });

  it("rolar de novo troca as que estavam na tela", () => {
    const first = campaignIdeas(SOURCES, seeded(7)).map((idea) => idea.name);
    const second = campaignIdeas(SOURCES, seeded(7), first).map((idea) => idea.name);
    expect(second.filter((name) => first.includes(name))).toEqual([]);
  });
});
