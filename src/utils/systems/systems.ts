export type SystemSlug = "ordem-paranormal" | "livre" | "sobrevivencia-zumbi" | "fantasia-5e";

export interface GameSystem {
  slug: SystemSlug;
  name: string;
  summary: string;
  cover: string;
  catalog: boolean;
  homebrew: boolean;
}

export const DEFAULT_SYSTEM: SystemSlug = "ordem-paranormal";
export const SURVIVAL_SYSTEM: SystemSlug = "sobrevivencia-zumbi";
export const FANTASY_SYSTEM: SystemSlug = "fantasia-5e";
export const FREE_SYSTEM: SystemSlug = "livre";

const OLD_ORDEM = "ordem";

export const SYSTEMS: readonly GameSystem[] = [
  {
    slug: "ordem-paranormal",
    name: "Ordem Paranormal",
    summary: "Ficha com as regras prontas",
    cover: "/midia/sistemas/ordem-paranormal.webp",
    catalog: true,
    homebrew: true,
  },
  {
    slug: "livre",
    name: "Livre",
    summary: "Você dá nome às barras, números e rolagens",
    cover: "/midia/sistemas/livre.webp",
    catalog: false,
    homebrew: false,
  },
  {
    slug: "sobrevivencia-zumbi",
    name: "Sobrevivência Zumbi",
    summary: "Sobreviver, criar laços e não perder a cabeça",
    cover: "/midia/sistemas/sobrevivencia-zumbi.webp",
    catalog: false,
    homebrew: false,
  },
  {
    slug: "fantasia-5e",
    name: "Fantasia 5E",
    summary: "Compatível com a 5ª edição",
    cover: "/midia/sistemas/fantasia-5e.webp",
    catalog: true,
    homebrew: false,
  },
];

export function isOrdem(slug: string): boolean {
  return slug === DEFAULT_SYSTEM || slug === OLD_ORDEM;
}

export function systemOf(slug: string): GameSystem | undefined {
  return SYSTEMS.find((system) => system.slug === (isOrdem(slug) ? DEFAULT_SYSTEM : slug));
}

export function fitsCampaign(system: string, campaignSystem: string): boolean {
  return system === FREE_SYSTEM || systemOf(system)?.slug === systemOf(campaignSystem)?.slug;
}
