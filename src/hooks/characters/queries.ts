import { skipToken, useQuery } from "@tanstack/react-query";
import { buildOrdemCatalog, EMPTY_CATALOG } from "@/utils/ordem/catalog";
import {
  getCharacter,
  listCampaignCharacters,
  listCatalog,
  listCharacters,
} from "@/api/characters";

export const characterKeys = {
  list: ["characters"],
  trash: ["trash", "characters"],
  one: (id: string) => ["characters", id],
  campaign: (campaignId: string | null) => ["characters", "campaign", campaignId],
  catalog: (campaignId: string | null = null) => ["catalog", campaignId ?? "base"],
} as const;

export function useCharacters(enabled = true) {
  return useQuery({ queryKey: characterKeys.list, queryFn: () => listCharacters(), enabled });
}

export function useTrashedCharacters() {
  return useQuery({ queryKey: characterKeys.trash, queryFn: () => listCharacters(true) });
}

export function useCampaignCharacters(campaignId: string | null) {
  return useQuery({
    queryKey: characterKeys.campaign(campaignId),
    queryFn: campaignId ? () => listCampaignCharacters(campaignId) : skipToken,
  });
}

export function useCharacter(id: string) {
  return useQuery({ queryKey: characterKeys.one(id), queryFn: () => getCharacter(id) });
}

export function useOrdemCatalog(campaignId: string | null = null, enabled = true) {
  const query = useQuery({
    queryKey: characterKeys.catalog(campaignId),
    queryFn: enabled ? () => listCatalog(campaignId) : skipToken,
    staleTime: Number.POSITIVE_INFINITY,
    select: buildOrdemCatalog,
  });
  return { ...query, catalog: query.data ?? EMPTY_CATALOG };
}

export function useCatalogEntries(campaignId: string | null = null) {
  return useQuery({
    queryKey: characterKeys.catalog(campaignId),
    queryFn: () => listCatalog(campaignId),
    staleTime: Number.POSITIVE_INFINITY,
  });
}
