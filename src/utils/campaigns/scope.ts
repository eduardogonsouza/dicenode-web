import type { Campaign } from "@/types/campaigns";

export const CAMPAIGN_PARAM = "campanha";
export const INVITE_PARAM = "convidar";
export const SCENE_PARAM = "cena";

export function withCampaign(path: string, campaignId: string | null) {
  if (!campaignId) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${CAMPAIGN_PARAM}=${campaignId}`;
}

export function scopeCampaign(
  campaignId: string | null,
  campaigns: readonly Campaign[] | undefined,
): Campaign | null {
  return campaigns?.find(({ id }) => id === campaignId) ?? null;
}
