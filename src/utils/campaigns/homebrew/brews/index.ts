import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import { HOMEBREW_ROOT } from "@/utils/catalog/source";
import { systemOf, type SystemSlug } from "@/utils/systems/systems";
import type { Brew, BrewSystem } from "./brew";
import { fantasyBrews } from "./fantasy";
import { freeBrews } from "./free";
import { ordemBrews } from "./ordem";
import { survivalBrews } from "./survival";

export const BREWS: Record<SystemSlug, BrewSystem> = {
  "ordem-paranormal": ordemBrews,
  "fantasia-5e": fantasyBrews,
  "sobrevivencia-zumbi": survivalBrews,
  livre: freeBrews,
};

export function brewsOf(system: string): BrewSystem | null {
  const known = systemOf(system);
  return known ? BREWS[known.slug] : null;
}

export const brewOf = (system: string, kind: string): Brew | null =>
  brewsOf(system)?.brews.find((brew) => brew.kind === kind) ?? null;

export const brewAt = (system: string, path: string | undefined): Brew | null =>
  brewsOf(system)?.brews.find((brew) => brew.path === path) ?? null;

export function homebrewPath(system: string, kind: string, campaignId: string, slug: string) {
  const params = new URLSearchParams({ [CAMPAIGN_PARAM]: campaignId });
  return `${HOMEBREW_ROOT}/${brewOf(system, kind)?.path}/${slug}?${params.toString()}`;
}
