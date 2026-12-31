import {
  queryOptions,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { buildOrdemCatalog, EMPTY_CATALOG } from "@/utils/ordem/catalog";
import {
  createCharacter,
  getCharacter,
  listCampaignCharacters,
  listCatalog,
  listCharacters,
  restoreCharacter,
} from "@/api/characters";
import { describeError } from "@/api/describeError";
import { catalogListSchema } from "@/utils/characters/schema";
import { readStored, writeStored } from "@/utils/storage";
import type { CharacterDraft } from "@/types/character";

const SAVED_CATALOG_KEY = "dicenode-catalog";
const savedCatalogSchema = catalogListSchema.shape.entries;

export const characterKeys = {
  list: ["characters"],
  trash: ["trash", "characters"],
  one: (id: string) => ["characters", id],
  campaign: (campaignId: string | null) => ["characters", "campaign", campaignId],
  catalog: (campaignId: string | null = null) => ["catalog", campaignId ?? "base"],
} as const;

export function refreshCharacters(client: QueryClient) {
  void client.invalidateQueries({ queryKey: characterKeys.list });
  void client.invalidateQueries({ queryKey: characterKeys.trash });
}

export function restoreFromTrash(client: QueryClient, id: string) {
  void restoreCharacter(id).then(
    () => refreshCharacters(client),
    (error: unknown) => toast.error(describeError(error)),
  );
}

export function useDuplicateCharacter() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (draft: CharacterDraft<object>) =>
      createCharacter({ ...draft, name: `${draft.name} (cópia)` }),
    onSuccess: (copy) => {
      void client.invalidateQueries({ queryKey: characterKeys.list });
      toast.success(`Cópia criada: ${copy.name}.`);
    },
    onError: (error) => toast.error(describeError(error)),
  });
}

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

export function useCharacter(
  id: string | null,
  { refetchInterval }: { refetchInterval?: number } = {},
) {
  return useQuery({
    queryKey: characterKeys.one(id ?? ""),
    queryFn: id ? () => getCharacter(id) : skipToken,
    refetchInterval,
  });
}

async function fetchCatalog(campaignId: string | null) {
  const entries = await listCatalog(campaignId);
  if (campaignId === null) {
    writeStored(SAVED_CATALOG_KEY, entries);
  }
  return entries;
}

function catalogQuery(campaignId: string | null, enabled = true) {
  return queryOptions({
    queryKey: characterKeys.catalog(campaignId),
    queryFn: enabled ? () => fetchCatalog(campaignId) : skipToken,
    initialData: () =>
      campaignId === null
        ? (readStored(SAVED_CATALOG_KEY, savedCatalogSchema) ?? undefined)
        : undefined,
    initialDataUpdatedAt: 0,
    staleTime: (query) => (query.state.dataUpdatedAt === 0 ? 0 : Number.POSITIVE_INFINITY),
    refetchInterval: false,
  });
}

export function useOrdemCatalog(campaignId: string | null = null, enabled = true) {
  const query = useQuery({ ...catalogQuery(campaignId, enabled), select: buildOrdemCatalog });
  return { ...query, catalog: query.data ?? EMPTY_CATALOG };
}

export function useCatalogLoader() {
  const client = useQueryClient();
  return async (campaignId: string | null) =>
    buildOrdemCatalog(await client.fetchQuery(catalogQuery(campaignId)));
}

export function useCatalogEntries(campaignId: string | null = null, enabled = true) {
  return useQuery(catalogQuery(campaignId, enabled));
}
