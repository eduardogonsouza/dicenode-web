import { useMemo, type ReactNode } from "react";
import { useCampaignSystem } from "@/hooks/campaigns/queries";
import { useCatalogBook } from "@/hooks/catalog/useCatalogBook";
import type { CatalogEntry } from "@/types/ordem";
import { CONDITION_KINDS } from "@/utils/systems/received";
import { FREE_SYSTEM, systemOf, type SystemSlug } from "@/utils/systems/systems";
import { ConditionsContext, type KnownCondition } from "./useConditionEffect";

const NO_ENTRIES: readonly CatalogEntry[] = [];

const knownCondition = (entry: CatalogEntry): KnownCondition => ({
  id: entry.id,
  kind: entry.kind,
  name: entry.name,
  description: typeof entry.data.description === "string" ? entry.data.description : "",
  homebrew: entry.campaignId !== null,
  draft: entry.draft ?? false,
});

interface ConditionSourceProps {
  campaignId: string | null;
  children: ReactNode;
}

export function SystemConditions({
  system,
  campaignId,
  children,
}: ConditionSourceProps & { system: SystemSlug }) {
  const {
    entries = NO_ENTRIES,
    isPending,
    error,
    retry,
  } = useCatalogBook(system, CONDITION_KINDS, campaignId);
  const conditions = useMemo(
    () =>
      entries
        .filter(({ kind }) => CONDITION_KINDS.includes(kind))
        .map(knownCondition)
        .sort((left, right) => left.name.localeCompare(right.name, "pt-BR")),
    [entries],
  );
  return (
    <ConditionsContext value={{ conditions, isPending, error, retry }}>
      {children}
    </ConditionsContext>
  );
}

export function ConditionEffects({ campaignId, children }: ConditionSourceProps) {
  const system = systemOf(useCampaignSystem(campaignId))?.slug ?? FREE_SYSTEM;
  return (
    <SystemConditions system={system} campaignId={campaignId}>
      {children}
    </SystemConditions>
  );
}
