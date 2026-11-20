import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteForgeDocument,
  listForge,
  renameForgeDocument,
  uploadForgeDocument,
} from "@/api/forge";

const LIST_REFRESH_MS = 120_000;

export const forgeKeys = {
  list: (tabletopId: string | null) => ["forge", tabletopId] as const,
  text: (documentId: string) => ["forge", "text", documentId] as const,
};

export function useForge(tabletopId: string | null, { poll = false }: { poll?: boolean } = {}) {
  return useQuery({
    queryKey: forgeKeys.list(tabletopId),
    queryFn: tabletopId ? () => listForge(tabletopId) : skipToken,
    // Signed links last an hour; refreshing keeps them valid while the table runs.
    refetchInterval: poll ? LIST_REFRESH_MS : 30 * 60_000,
    refetchIntervalInBackground: false,
  });
}

export function useRefreshForge(tabletopId: string | null) {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: forgeKeys.list(tabletopId) });
}

export function useForgeText(documentId: string, url: string | undefined) {
  return useQuery({
    queryKey: forgeKeys.text(documentId),
    queryFn: url
      ? async () => {
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error(`download ${response.status}`);
          }
          return response.text();
        }
      : skipToken,
    staleTime: Infinity,
  });
}

export function useForgeActions(tabletopId: string, onChanged?: () => void) {
  const refresh = useRefreshForge(tabletopId);
  const settle = async () => {
    await refresh();
    onChanged?.();
  };
  return {
    upload: useMutation({
      mutationFn: ({ file, title }: { file: File; title?: string }) =>
        uploadForgeDocument(tabletopId, file, title),
      onSuccess: settle,
    }),
    rename: useMutation({
      mutationFn: ({ id, title }: { id: string; title: string }) =>
        renameForgeDocument(tabletopId, id, title),
      onSuccess: settle,
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteForgeDocument(tabletopId, id),
      onSuccess: settle,
    }),
  };
}
