import type { Campaign } from "@/types/campaigns";
import { sameText } from "@/utils/search";
import { fantasy } from "./descriptions/fantasy";
import { free } from "./descriptions/free";
import { ordem } from "./descriptions/ordem";
import { survival } from "./descriptions/survival";

export type SystemSlug = "ordem-paranormal" | "livre" | "sobrevivencia-zumbi" | "fantasia-5e";
export type BlockSystem = Exclude<SystemSlug, "ordem-paranormal">;

export interface RuleOption {
  key: string;
  title: string;
  choices: readonly { value: string; label: string }[];
}

export interface GameSystem {
  slug: SystemSlug;
  name: string;
  oldNames: readonly string[];
  pitch: string;
  cover: string;
  catalogHint: string;
  importsCris: boolean;
  resourceChoice: boolean;
  dangerRoll: boolean;
  fixedPools: boolean;
  borrowsCampaignBook: boolean;
  rules: readonly RuleOption[];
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

export function alternateCreatureSystem(system: string): { system: SystemSlug; label: string } {
  return isOrdem(system)
    ? { system: FREE_SYSTEM, label: "Usar ficha Livre" }
    : { system: DEFAULT_SYSTEM, label: "Usar ficha de Ordem" };
}

export function ruleOf(
  campaign: Pick<Campaign, "system" | "rules"> | undefined,
  key: string,
): string {
  const known = campaign ? systemOf(campaign.system) : undefined;
  const option = (known ? known.rules : SYSTEMS.flatMap(({ rules }) => rules)).find(
    (rule) => rule.key === key,
  );
  if (!option) return "";
  const chosen = known ? campaign?.rules?.[key] : undefined;
  return chosen && option.choices.some(({ value }) => value === chosen)
    ? chosen
    : (option.choices[0]?.value ?? "");
}
