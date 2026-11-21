import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import type { CatalogEntry } from "@/types/ordem";
import { kindsFor, type KindSpec } from "./kinds";

export const HOMEBREW_ROOT = "/homebrew";

const HOMEBREW_ORDER = [
  "weapon",
  "item",
  "upgrade",
  "power",
  "ritual",
  "condition",
  "origin",
  "class",
  "trail",
];

export function scopeSuffix(params: URLSearchParams) {
  const campaignId = params.get(CAMPAIGN_PARAM);
  return campaignId ? `?${new URLSearchParams({ [CAMPAIGN_PARAM]: campaignId }).toString()}` : "";
}

export function homebrewKinds(): KindSpec[] {
  return HOMEBREW_ORDER.map(
    (name) => kindsFor(true).find((kind) => kind.kind === name) as KindSpec,
  );
}

export function firstHomebrewKind(entries: readonly CatalogEntry[]): KindSpec {
  const kinds = kindsFor(true);
  const kindOf = (name: string) => kinds.find((kind) => kind.kind === name) as KindSpec;
  const withHomebrew = HOMEBREW_ORDER.find((name) =>
    entries.some((entry) => entry.kind === name && entry.campaignId !== null),
  );
  return kindOf(withHomebrew ?? "weapon");
}

export const EDIT_PARAM = "editar";

export type EditMode = "novo" | "1";

export function homebrewPath(path: string, campaignId: string, slug?: string, edit?: EditMode) {
  const params = new URLSearchParams({ [CAMPAIGN_PARAM]: campaignId });
  if (edit) params.set(EDIT_PARAM, edit);
  return `${HOMEBREW_ROOT}/${path}${slug ? `/${slug}` : ""}?${params.toString()}`;
}
