import { useQuery } from "@tanstack/react-query";
import { buildOrdemCatalog, EMPTY_CATALOG } from "@/features/ordem/catalog";
import { getCharacter, listCatalog, listCharacters } from "./api";

export const characterKeys = {
  list: ["characters"],
  trash: ["trash", "characters"],
  one: (id: string) => ["characters", id],
  catalog: ["catalog"],
} as const;

export function useCharacters() {
  return useQuery({ queryKey: characterKeys.list, queryFn: () => listCharacters() });
}

export function useTrashedCharacters() {
  return useQuery({ queryKey: characterKeys.trash, queryFn: () => listCharacters(true) });
}

export function useCharacter(id: string) {
  return useQuery({ queryKey: characterKeys.one(id), queryFn: () => getCharacter(id) });
}

export function useOrdemCatalog() {
  const query = useQuery({
    queryKey: characterKeys.catalog,
    queryFn: listCatalog,
    staleTime: Number.POSITIVE_INFINITY,
    select: buildOrdemCatalog,
  });
  return { ...query, catalog: query.data ?? EMPTY_CATALOG };
}

export function useCatalogEntries() {
  return useQuery({
    queryKey: characterKeys.catalog,
    queryFn: listCatalog,
    staleTime: Number.POSITIVE_INFINITY,
  });
}
