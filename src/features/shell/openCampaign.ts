import { CAMPAIGN_PARAM, scopeCampaign } from "@/features/campaigns/scope";
import type { Campaign } from "@/types/campaigns";

export const OPEN_CAMPAIGN_KEY = "dicenode:campanha-aberta";

const CAMPAIGN_PATH = /^\/campanhas\/([^/]+)(?:\/membros)?\/?$/;

interface OpenCampaignInput {
  pathname: string;
  search: string;
  stored: string | null;
  campaigns: readonly Campaign[] | undefined;
}

export function campaignIdInUrl(pathname: string, search: string) {
  return CAMPAIGN_PATH.exec(pathname)?.[1] ?? new URLSearchParams(search).get(CAMPAIGN_PARAM);
}

export function resolveOpenCampaign({ pathname, search, stored, campaigns }: OpenCampaignInput) {
  if (pathname === "/campanhas") {
    return { campaign: null, remember: null };
  }
  const wanted = campaignIdInUrl(pathname, search) ?? stored;
  if (!campaigns) {
    return { campaign: null, remember: wanted };
  }
  const campaign = scopeCampaign(wanted, campaigns);
  return { campaign, remember: campaign?.id ?? null };
}
