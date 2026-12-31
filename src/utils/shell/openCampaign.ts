import { CAMPAIGN_PARAM, scopeCampaign } from "@/utils/campaigns/scope";
import type { Campaign } from "@/types/campaigns";

export const OPEN_CAMPAIGN_KEY = "dicenode:campanha-aberta";

const CAMPAIGN_PATH = /^\/campanhas\/(?!nova\/?$)([^/]+)(?:\/(?:membros|forja(?:\/modelos)?))?\/?$/;
const SCOPED_LIST_PATH =
  /^\/(?:(?:fichas|campanhas)\/nova\/?$|fichas\/?$|(?:arquivo|catalogo|homebrew)(?:\/|$))/;

interface OpenCampaignInput {
  pathname: string;
  search: string;
  stored: string | null;
  campaigns: readonly Campaign[] | undefined;
  pageCampaignId?: string | null;
}

function campaignIdInUrl(pathname: string, search: string) {
  return CAMPAIGN_PATH.exec(pathname)?.[1] ?? new URLSearchParams(search).get(CAMPAIGN_PARAM);
}

export function resolveOpenCampaign({
  pathname,
  search,
  stored,
  campaigns,
  pageCampaignId,
}: OpenCampaignInput) {
  const urlCampaignId = campaignIdInUrl(pathname, search);
  const inUrl = urlCampaignId !== null;
  if (pathname === "/campanhas" || (!inUrl && SCOPED_LIST_PATH.test(pathname))) {
    return { campaign: null, remember: null, inUrl };
  }
  const wanted = urlCampaignId ?? (pageCampaignId === undefined ? stored : pageCampaignId);
  if (!campaigns) {
    return { campaign: null, remember: wanted, inUrl };
  }
  const campaign = scopeCampaign(wanted, campaigns);
  return { campaign, remember: campaign?.id ?? null, inUrl };
}
