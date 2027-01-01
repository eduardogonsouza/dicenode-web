import { useMemo } from "react";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { useCatalogBook } from "@/hooks/catalog/useCatalogBook";
import type { CharacterRecord } from "@/types/character";
import { BREWS } from "@/utils/campaigns/homebrew/brews";
import { CATALOGS } from "@/utils/catalog/systems";
import { buildOrdemCatalog, EMPTY_CATALOG } from "@/utils/ordem/catalog";
import { FREE_SYSTEM, systemOf, type SystemSlug } from "@/utils/systems/systems";

export function useSheetSource({
  system,
  campaignId,
}: Pick<CharacterRecord, "system" | "campaignId">) {
  const campaigns = useCampaigns(campaignId !== null);
  const campaign = campaigns.data?.find(({ id }) => id === campaignId);
  const own = systemOf(system)?.slug;
  const from = own === FREE_SYSTEM ? systemOf(campaign?.system ?? "")?.slug : own;
  return { from, campaign };
}

export function useSheetBook(
  from: SystemSlug,
  kinds: readonly string[],
  campaignId: string | null,
) {
  const book = useCatalogBook(from, kinds, campaignId);
  const specs = CATALOGS[from].kinds(campaignId !== null);
  const { entries, catalog } = useMemo(() => {
    const all = book.entries ?? [];
    const catalog = BREWS[from].inCatalog ? buildOrdemCatalog(all) : EMPTY_CATALOG;
    const rankOf = (entry: (typeof all)[number]) =>
      specs.find(({ kind }) => kind === entry.kind)?.order?.(entry, catalog) ?? 0;
    return {
      catalog,
      entries: all
        .filter(({ kind }) => kinds.includes(kind))
        .sort(
          (left, right) =>
            kinds.indexOf(left.kind) - kinds.indexOf(right.kind) ||
            rankOf(left) - rankOf(right) ||
            left.name.localeCompare(right.name, "pt-BR"),
        ),
    };
  }, [book.entries, from, kinds, specs]);
  return { ...book, entries: book.entries && entries, catalog, specs };
}
