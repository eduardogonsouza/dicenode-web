import type { GameSystem } from "../systems";

export const free: GameSystem = {
  slug: "livre",
  name: "Livre",
  oldNames: [],
  pitch: "Para jogar o seu próprio sistema",
  cover: "/midia/sistemas/livre-capa.webp",
  catalogHint: "O que você criou para esta campanha.",
  importsCris: false,
  resourceChoice: false,
  dangerRoll: false,
  fixedPools: false,
  borrowsCampaignBook: true,
  rules: [
    {
      key: "modelo",
      title: "Modelo das fichas novas",
      choices: [
        { value: "perguntar", label: "Perguntar" },
        { value: "herois", label: "Heróis" },
        { value: "investigacao", label: "Investigação" },
        { value: "vazio", label: "Vazio" },
      ],
    },
  ],
};
