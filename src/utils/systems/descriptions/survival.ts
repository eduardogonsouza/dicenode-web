import type { GameSystem } from "../systems";

export const survival: GameSystem = {
  slug: "sobrevivencia-zumbi",
  name: "Sobrevivência Zumbi",
  oldNames: [],
  pitch: "Para jogar RPG de zumbi",
  cover: "/midia/sistemas/sobrevivencia-zumbi-capa.webp",
  catalogHint: "Armas, talentos e ferimentos prontos, e o homebrew desta campanha.",
  importsCris: false,
  resourceChoice: false,
  dangerRoll: true,
  fixedPools: false,
  borrowsCampaignBook: false,
  rules: [
    {
      key: "insistir",
      title: "Insistir na rolagem",
      choices: [
        { value: "sobe", label: "Tensão sobe 1" },
        { value: "fica", label: "Tensão não sobe" },
      ],
    },
  ],
};
