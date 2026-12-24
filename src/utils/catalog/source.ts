import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import { kindsFor, type KindSpec } from "./kinds";

export const HOMEBREW_ROOT = "/homebrew";

export function scopeSuffix(params: URLSearchParams) {
  const campaignId = params.get(CAMPAIGN_PARAM);
  return campaignId ? `?${new URLSearchParams({ [CAMPAIGN_PARAM]: campaignId }).toString()}` : "";
}

export function homebrewSpec(kind: string): KindSpec {
  return kindsFor(true).find((spec) => spec.kind === kind) as KindSpec;
}

export function homebrewPath(kind: string, campaignId: string, slug: string) {
  const params = new URLSearchParams({ [CAMPAIGN_PARAM]: campaignId });
  return `${HOMEBREW_ROOT}/${homebrewSpec(kind).path}/${slug}?${params.toString()}`;
}
