import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";

export const HOMEBREW_ROOT = "/homebrew";

export const SYSTEM_PARAM = "sistema";

export function scopeSuffix(params: URLSearchParams) {
  const kept = [CAMPAIGN_PARAM, SYSTEM_PARAM].flatMap((key) => {
    const value = params.get(key);
    return value ? [[key, value]] : [];
  });
  return kept.length > 0 ? `?${new URLSearchParams(kept).toString()}` : "";
}
