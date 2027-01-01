import type { GameSystem } from "../systems";

export const fantasy: GameSystem = {
  slug: "fantasia-5e",
  name: "Fantasia medieval",
  oldNames: ["Fantasia 5E"],
  pitch: "Para jogar D&D 5ª edição",
  cover: "/midia/sistemas/fantasia-5e-capa.webp",
  catalogHint: "Classes, espécies e outras regras abertas para consultar.",
  importsCris: false,
  resourceChoice: false,
  dangerRoll: false,
  fixedPools: false,
  borrowsCampaignBook: false,
  rules: [
    {
      key: "critico",
      title: "Dano no acerto crítico",
      choices: [
        { value: "dobro", label: "Dobrar os dados" },
        { value: "maximo", label: "Dados normais mais o máximo" },
      ],
    },
  ],
};
