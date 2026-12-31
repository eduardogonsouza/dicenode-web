import { sameText } from "@/utils/search";
import { fantasy } from "./descriptions/fantasy";
import { free } from "./descriptions/free";
import { ordem } from "./descriptions/ordem";
import { survival } from "./descriptions/survival";

export type SystemSlug = "ordem-paranormal" | "livre" | "sobrevivencia-zumbi" | "fantasia-5e";
export type BlockSystem = Exclude<SystemSlug, "ordem-paranormal">;

export interface GameSystem {
  slug: SystemSlug;
  name: string;
  oldNames: readonly string[];
  pitch: string;
  cover: string;
  catalogHint: string | null;
  homebrew: boolean;
  guidedCreation: boolean;
  importsCris: boolean;
  resourceChoice: boolean;
}

export const DEFAULT_SYSTEM: SystemSlug = "ordem-paranormal";
export const SURVIVAL_SYSTEM: SystemSlug = "sobrevivencia-zumbi";
export const FANTASY_SYSTEM: SystemSlug = "fantasia-5e";
export const FREE_SYSTEM: SystemSlug = "livre";

const OLD_ORDEM = "ordem";

const DESCRIPTIONS: Record<SystemSlug, GameSystem> = {
  "ordem-paranormal": ordem,
  "fantasia-5e": fantasy,
  "sobrevivencia-zumbi": survival,
  livre: free,
};

export const SYSTEMS: readonly GameSystem[] = Object.values(DESCRIPTIONS);

export function isOrdem(slug: string): boolean {
  return slug === DEFAULT_SYSTEM || slug === OLD_ORDEM;
}

export function systemOf(slug: string): GameSystem | undefined {
  return SYSTEMS.find((system) => system.slug === (isOrdem(slug) ? DEFAULT_SYSTEM : slug));
}

export function systemNamed(text: string): GameSystem | undefined {
  return SYSTEMS.find(({ slug, name, oldNames }) =>
    [slug, name, ...oldNames].some((known) => sameText(known, text)),
  );
}

export function blockSystemOf(slug: string): BlockSystem {
  const known = systemOf(slug)?.slug;
  return !known || known === "ordem-paranormal" ? "livre" : known;
}

export function fitsCampaign(system: string, campaignSystem: string): boolean {
  return system === FREE_SYSTEM || systemOf(system)?.slug === systemOf(campaignSystem)?.slug;
}
