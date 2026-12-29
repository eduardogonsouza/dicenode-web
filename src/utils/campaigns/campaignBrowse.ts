import { formatRelative } from "@/utils/format";
import type { BrowseFacet, BrowseOrderOption, CampaignOrder } from "@/types/browse";
import type { Campaign } from "@/types/campaigns";

export const ROLE_LABEL = { master: "Mestre", player: "Jogador" } as const;

export const ROLE_LINE = { master: "Você mestra", player: "Você joga" } as const;

export const CAMPAIGN_ORDERS: readonly BrowseOrderOption<CampaignOrder>[] = [
  { value: "mexida", label: "Atividade mais recente" },
  { value: "nome", label: "Nome" },
  { value: "criada", label: "Criadas por último" },
];

export const ROLE_FACET = "papel";

export const campaignFacets: BrowseFacet<Campaign>[] = [
  {
    key: ROLE_FACET,
    label: "Papel",
    valueOf: (campaign) => campaign.role,
    labelOf: (value) => ROLE_LABEL[value as Campaign["role"]] ?? value,
    order: ["master", "player"],
  },
];

export function lastActivity({ updatedAt, tabletopUpdatedAt }: Campaign) {
  return Math.max(Date.parse(updatedAt), tabletopUpdatedAt ? Date.parse(tabletopUpdatedAt) : 0);
}

export function latestCampaign(campaigns: readonly Campaign[]): Campaign | null {
  return campaigns.reduce<Campaign | null>(
    (latest, campaign) =>
      latest === null || lastActivity(campaign) > lastActivity(latest) ? campaign : latest,
    null,
  );
}

const compareBy: Record<CampaignOrder, (left: Campaign, right: Campaign) => number> = {
  mexida: (left, right) => lastActivity(right) - lastActivity(left),
  nome: (left, right) => left.name.localeCompare(right.name, "pt-BR"),
  criada: (left, right) => right.createdAt.localeCompare(left.createdAt),
};

export function sortCampaigns(campaigns: readonly Campaign[], order: CampaignOrder) {
  return campaigns.toSorted(compareBy[order]);
}

export function tableFact(campaign: Campaign) {
  if (!campaign.tabletopId) return "Sem mesa";
  if (!campaign.tabletopUpdatedAt) return "Ainda vazia";
  return `Salva ${formatRelative(campaign.tabletopUpdatedAt)}`;
}

export function tableLine(campaign: Campaign) {
  if (!campaign.tabletopId) return "Sem mesa";
  if (!campaign.tabletopUpdatedAt) return "Mesa vazia";
  return `Mesa salva ${formatRelative(campaign.tabletopUpdatedAt)}`;
}
