import { CAMPAIGN_PARAM } from "@/features/campaigns/scope";
import type { CatalogEntry } from "@/types/ordem";
import { kindsFor, type KindSpec } from "./kinds";

export const SOURCE_PARAM = "fonte";

export type Source = "tudo" | "homebrew";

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

export function readSource(params: URLSearchParams): Source {
  return params.get(SOURCE_PARAM) === "homebrew" ? "homebrew" : "tudo";
}

export function scopeSuffix(params: URLSearchParams) {
  const kept = new URLSearchParams();
  for (const key of [CAMPAIGN_PARAM, SOURCE_PARAM]) {
    const value = params.get(key);
    if (value) kept.set(key, value);
  }
  return kept.size > 0 ? `?${kept.toString()}` : "";
}

export function bySource(entries: readonly CatalogEntry[], source: Source) {
  return source === "tudo" ? [...entries] : entries.filter((entry) => entry.campaignId !== null);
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
  const params = new URLSearchParams({ [CAMPAIGN_PARAM]: campaignId, [SOURCE_PARAM]: "homebrew" });
  if (edit) params.set(EDIT_PARAM, edit);
  return `/catalogo/${path}${slug ? `/${slug}` : ""}?${params.toString()}`;
}
