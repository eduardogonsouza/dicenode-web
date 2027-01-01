import { skipToken, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { listSystemCatalog } from "@/api/characters";
import { useHomebrewEntries } from "@/hooks/campaigns/homebrew/queries";
import { useCatalogEntries } from "@/hooks/characters/queries";
import { CATALOGS } from "@/utils/catalog/systems";
import { DEFAULT_SYSTEM, type SystemSlug } from "@/utils/systems/systems";

export function useSystemBook(system: string, kind: string | null, enabled = true) {
  return useQuery({
    queryKey: ["catalog", system, kind],
    queryFn: enabled ? () => listSystemCatalog(system, kind) : skipToken,
    staleTime: Number.POSITIVE_INFINITY,
    refetchInterval: false,
  });
}

export function useCatalogBook(system: SystemSlug, kind: string, campaignId: string | null) {
  const { oneKindAtATime, bookKinds } = CATALOGS[system];
  const hasBook = oneKindAtATime && bookKinds.includes(kind);
  const hasOwn = oneKindAtATime && campaignId !== null;
  const bookAlone = !oneKindAtATime && campaignId === null && system !== DEFAULT_SYSTEM;
  const together = useCatalogEntries(campaignId, !oneKindAtATime && !bookAlone);
  const book = useSystemBook(system, bookAlone ? null : kind, hasBook || bookAlone);
  const own = useHomebrewEntries(campaignId, hasOwn);
  const asked = [...(hasBook ? [book] : []), ...(hasOwn ? [own] : [])];
  const ready = (!hasBook || book.data !== undefined) && (!hasOwn || !own.isPending);
  const joined = useMemo(
    () => (ready ? [...(book.data ?? []), ...(own.data ?? [])] : undefined),
    [ready, book.data, own.data],
  );
  if (!oneKindAtATime) {
    const { data, isPending, error, refetch } = bookAlone ? book : together;
    return { entries: data, isPending, error, retry: () => void refetch() };
  }
  const failed = asked.filter(({ isError }) => isError);
  return {
    entries: joined,
    isPending: asked.some(({ isPending }) => isPending),
    error: failed[0]?.error ?? null,
    retry: () => failed.forEach((query) => void query.refetch()),
  };
}
