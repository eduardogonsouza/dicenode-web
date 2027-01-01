import { useMemo } from "react";
import { useHomebrewEntries } from "@/hooks/campaigns/homebrew/queries";
import { useCatalogEntries, useOrdemCatalog } from "@/hooks/characters/queries";
import type { Campaign } from "@/types/campaigns";
import { readText } from "@/utils/archive/entries";
import { brewsOf } from "@/utils/campaigns/homebrew/brews";
import type { PartContext } from "@/utils/campaigns/homebrew/questions";

export function useCampaignHomebrew(campaign: Campaign | null) {
  const campaignId = campaign?.id ?? null;
  const resource = campaign?.resource ?? null;
  const system = brewsOf(campaign?.system ?? "");
  const inCatalog = system?.inCatalog === true;
  const withBook = useCatalogEntries(campaignId, inCatalog);
  const { catalog } = useOrdemCatalog(campaignId, inCatalog);
  const alone = useHomebrewEntries(campaignId, system !== null && !inCatalog);
  const entries = inCatalog ? withBook : alone;
  const own = alone.data;
  const context = useMemo((): PartContext => {
    if (inCatalog) {
      return {
        resource,
        classes: catalog.classes.map(({ id, name }) => ({ value: id, label: name })),
      };
    }
    const ofKind = (kind: string) => (own ?? []).filter((entry) => entry.kind === kind);
    return {
      resource,
      classes: ofKind("class").map(({ name }) => ({ value: name, label: name })),
      ownTypes: ofKind("custom").flatMap(({ data }) => readText(data, "type") || []),
    };
  }, [inCatalog, catalog, own, resource]);
  return { system, entries, catalog, context };
}
