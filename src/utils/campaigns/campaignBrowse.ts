import { formatRelative } from "@/utils/format";
import type { BrowseFacet, BrowseOrderOption, CampaignOrder } from "@/types/browse";
import type { Campaign } from "@/types/campaigns";

export const ROLE_LABEL = { master: "Mestre", player: "Jogador" } as const;

export const CAMPAIGN_ORDERS: readonly BrowseOrderOption<CampaignOrder>[] = [
  { value: "mexida", label: "Atividade mais recente" },
  { value: "nome", label: "Nome" },
  { value: "criada", label: "Criadas por último" },
];

export const campaignFacets: BrowseFacet<Campaign>[] = [
  {
    key: "papel",
    label: "Papel",
    valueOf: (campaign) => campaign.role,
    labelOf: (value) => ROLE_LABEL[value as Campaign["role"]] ?? value,
    order: ["master", "player"],
  },
];

const compareBy: Record<CampaignOrder, (left: Campaign, right: Campaign) => number> = {
  mexida: (left, right) => right.updatedAt.localeCompare(left.updatedAt),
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
