import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createForgeDesign,
  deleteForgeDocument,
  listForge,
  replaceForgeDesign,
  updateForgeDocument,
  uploadForgeDocument,
} from "@/api/forge";
import type { ForgeDesign, ForgeDocument, ForgeList } from "@/types/forge";
import { profileKeys } from "@/hooks/profile/queries";

type DocumentPatch = Partial<Pick<ForgeDocument, "title" | "shared">>;

const LIST_REFRESH_MS = 120_000;

const forgeKeys = {
  all: ["forge"] as const,
  list: (path: string | null) => ["forge", "list", path] as const,
  text: (documentId: string) => ["forge", "text", documentId] as const,
};

export function useForge(path: string | null, { poll = false }: { poll?: boolean } = {}) {
  return useQuery({
    queryKey: forgeKeys.list(path),
    queryFn: path ? () => listForge(path) : skipToken,
    refetchInterval: poll ? LIST_REFRESH_MS : 30 * 60_000,
    refetchIntervalInBackground: false,
  });
}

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
    refetchInterval: false,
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
  const patchListed = (id: string, patch: DocumentPatch) =>
    client.setQueryData<ForgeList>(
      forgeKeys.list(path),
      (list) =>
        list && {
          ...list,
          documents: list.documents.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        },
    );
  return {
    upload: useMutation({
      mutationFn: ({ file, shared }: { file: File; shared: boolean }) =>
        uploadForgeDocument(path, file, shared),
      onSuccess: settle,
    }),
    update: useMutation({
      mutationFn: ({ id, patch }: { id: string; patch: DocumentPatch }) =>
        updateForgeDocument(path, id, patch),
      onMutate: async ({ id, patch }) => {
        await client.cancelQueries({ queryKey: forgeKeys.list(path) });
        const before = client
          .getQueryData<ForgeList>(forgeKeys.list(path))
          ?.documents.find((item) => item.id === id);
        patchListed(id, patch);
        return before && { title: before.title, shared: before.shared };
      },
      onError: (_error, { id }, before) => {
        if (before) patchListed(id, before);
      },
      onSuccess: settle,
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteForgeDocument(path, id),
      onSuccess: settle,
    }),
  };
}

export function useForgeDesignSave(path: string) {
  const refresh = useRefreshForge();
  const client = useQueryClient();
  const settle = async () => {
    await refresh();
    void client.invalidateQueries({ queryKey: profileKeys.storage });
  };
  return {
    create: useMutation({
      scope: { id: "forge-design" },
      networkMode: "always",
      mutationFn: (input: { image: Blob; design: ForgeDesign; title: string }) =>
        createForgeDesign(path, input),
      onSuccess: settle,
    }),
    replace: useMutation({
      scope: { id: "forge-design" },
      networkMode: "always",
      mutationFn: ({
        documentId,
        ...input
      }: {
        documentId: string;
        image: Blob;
        design: ForgeDesign;
        revision: number;
      }) => replaceForgeDesign(path, documentId, input),
      onSuccess: settle,
    }),
  };
}

export function useForgeDocument(path: string | null, documentId: string | null) {
  const query = useForge(documentId ? path : null);
  const document = query.data?.documents.find((item) => item.id === documentId) ?? null;
  return { ...query, document };
}
