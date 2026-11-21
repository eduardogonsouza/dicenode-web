import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteForgeDocument,
  listForge,
  renameForgeDocument,
  uploadForgeDocument,
} from "@/api/forge";
import { profileKeys } from "@/hooks/profile/queries";

const LIST_REFRESH_MS = 120_000;

export const forgeKeys = {
  all: ["forge"] as const,
  list: (path: string | null) => ["forge", "list", path] as const,
  text: (documentId: string) => ["forge", "text", documentId] as const,
};

export function useForge(path: string | null, { poll = false }: { poll?: boolean } = {}) {
  return useQuery({
    queryKey: forgeKeys.list(path),
    queryFn: path ? () => listForge(path) : skipToken,
    // Signed links last an hour; refreshing keeps them valid while the table runs.
    refetchInterval: poll ? LIST_REFRESH_MS : 30 * 60_000,
    refetchIntervalInBackground: false,
  });
}

/** Refreshes every forge list on screen: the campaign's and its tables' are the same documents. */
export function useRefreshForge() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ["forge", "list"] });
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

export function useForgeActions(path: string, onChanged?: () => void) {
  const refresh = useRefreshForge();
  const client = useQueryClient();
  const settle = async () => {
    await refresh();
    void client.invalidateQueries({ queryKey: profileKeys.storage });
    onChanged?.();
  };
  return {
    upload: useMutation({
      mutationFn: ({ file, title }: { file: File; title?: string }) =>
        uploadForgeDocument(path, file, title),
      onSuccess: settle,
    }),
    rename: useMutation({
      mutationFn: ({ id, title }: { id: string; title: string }) =>
        renameForgeDocument(path, id, title),
      onSuccess: settle,
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteForgeDocument(path, id),
      onSuccess: settle,
    }),
  };
}
