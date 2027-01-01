import {
  queryOptions,
  skipToken,
  useQueries,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { listSystemCatalog } from "@/api/characters";
import { useHomebrewEntries } from "@/hooks/campaigns/homebrew/queries";
import { useCatalogEntries } from "@/hooks/characters/queries";
import type { CatalogEntry } from "@/types/ordem";
import { CATALOGS } from "@/utils/catalog/systems";
import { DEFAULT_SYSTEM, type SystemSlug } from "@/utils/systems/systems";

const systemBook = (system: string, kind: string | null, enabled = true) =>
  queryOptions({
    queryKey: ["catalog", system, kind],
    queryFn: enabled ? () => listSystemCatalog(system, kind) : skipToken,
    staleTime: Number.POSITIVE_INFINITY,
    refetchInterval: false,
  });

export function useSystemBook(system: string, kind: string | null, enabled = true) {
  return useQuery(systemBook(system, kind, enabled));
}

function joinBooks(books: UseQueryResult<CatalogEntry[]>[]) {
  const failed = books.filter(({ isError }) => isError);
  return {
    data: books.every(({ data }) => data) ? books.flatMap(({ data }) => data ?? []) : undefined,
    isPending: books.some(({ isPending }) => isPending),
    isError: failed.length > 0,
    error: failed[0]?.error ?? null,
    refetch: () => Promise.all(failed.map((book) => book.refetch())),
  };
}

export function useCatalogBook(
  system: SystemSlug,
  kinds: readonly string[],
  campaignId: string | null,
) {
  const { oneKindAtATime, bookKinds } = CATALOGS[system];
  const inBook = oneKindAtATime ? kinds.filter((kind) => bookKinds.includes(kind)) : [];
  const hasOwn = oneKindAtATime && campaignId !== null;
  const bookAlone = !oneKindAtATime && campaignId === null && system !== DEFAULT_SYSTEM;
  const together = useCatalogEntries(campaignId, !oneKindAtATime && !bookAlone && kinds.length > 0);
  const whole = useSystemBook(system, null, bookAlone);
  const book = useQueries({
    queries: inBook.map((kind) => systemBook(system, kind)),
    combine: joinBooks,
  });
  const own = useHomebrewEntries(campaignId, hasOwn);
  const asked = [book, ...(hasOwn ? [own] : [])];
  const ready = book.data !== undefined && (!hasOwn || !own.isPending);
  const joined = useMemo(
    () => (ready ? [...(book.data ?? []), ...(own.data ?? [])] : undefined),
    [ready, book.data, own.data],
  );
  if (!oneKindAtATime) {
    const { data, isPending, error, refetch } = bookAlone ? whole : together;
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
