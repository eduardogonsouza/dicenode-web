import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import { kindsFor, type KindSpec } from "./kinds";

export const HOMEBREW_ROOT = "/homebrew";

export const SYSTEM_PARAM = "sistema";

export function scopeSuffix(params: URLSearchParams) {
  const kept = [CAMPAIGN_PARAM, SYSTEM_PARAM].flatMap((key) => {
    const value = params.get(key);
    return value ? [[key, value]] : [];
  });
  return kept.length > 0 ? `?${new URLSearchParams(kept).toString()}` : "";
}

export function homebrewSpec(kind: string): KindSpec {
  return kindsFor(true).find((spec) => spec.kind === kind) as KindSpec;
}

export function homebrewPath(kind: string, campaignId: string, slug: string) {
  const params = new URLSearchParams({ [CAMPAIGN_PARAM]: campaignId });
  return `${HOMEBREW_ROOT}/${homebrewSpec(kind).path}/${slug}?${params.toString()}`;
}
