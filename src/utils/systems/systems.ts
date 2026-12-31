export type SystemSlug = "ordem-paranormal" | "livre" | "sobrevivencia-zumbi";

export interface GameSystem {
  slug: SystemSlug;
  name: string;
  summary: string;
  catalog: boolean;
  homebrew: boolean;
}

export const DEFAULT_SYSTEM: SystemSlug = "ordem-paranormal";
export const SURVIVAL_SYSTEM: SystemSlug = "sobrevivencia-zumbi";
export const FREE_SYSTEM: SystemSlug = "livre";

const OLD_ORDEM = "ordem";

export const SYSTEMS: readonly GameSystem[] = [
  {
    slug: "ordem-paranormal",
    name: "Ordem Paranormal",
    summary: "Ficha com as regras prontas",
    catalog: true,
    homebrew: true,
  },
  {
    slug: "livre",
    name: "Livre",
    summary: "Você dá nome às barras, números e rolagens",
    catalog: false,
    homebrew: false,
  },
  {
    slug: "sobrevivencia-zumbi",
    name: "Sobrevivência Zumbi",
    summary: "Sobreviver, criar laços e não perder a cabeça",
    catalog: false,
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
