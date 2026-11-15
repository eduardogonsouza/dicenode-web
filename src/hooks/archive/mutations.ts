import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  Creature,
  CreatureDraft,
  ObjectItem,
  ObjectItemDraft,
  TokenItem,
  TokenItemDraft,
} from "@/types/archive";
import {
  createCreature,
  createObjectItem,
  createTokenItem,
  deleteCreature,
  deleteObjectItem,
  deleteTokenItem,
  updateCreature,
  updateObjectItem,
  updateTokenItem,
} from "@/api/archive";
import { cacheKeyFor } from "@/utils/archive/cacheKey";
import { LIBRARY_LINK_KEY } from "@/utils/archive/entries";
import { archiveKeys } from "./queries";

type Keyed = { id: string };

function useCacheWriter() {
  const client = useQueryClient();
  return {
    put<T extends Keyed & { campaignId?: string | null }>(key: readonly unknown[], item: T) {
      const target = cacheKeyFor(item, key);
      if (target !== key) {
        void client.invalidateQueries({ queryKey: target });
        return;
      }
      client.setQueryData<T[]>(key, (items) =>
        items?.some((entry) => entry.id === item.id)
          ? items.map((entry) => (entry.id === item.id ? item : entry))
          : [...(items ?? []), item],
      );
    },
    drop(key: readonly unknown[], id: string) {
      client.setQueryData<Keyed[]>(key, (items) => items?.filter((entry) => entry.id !== id));
    },
  };
}

export function useSaveCreature() {
  const cache = useCacheWriter();
  return useMutation({
    scope: { id: "save-creature" },
    mutationFn: ({ id, draft }: { id: string; draft: CreatureDraft }) => updateCreature(id, draft),
    onSuccess: (creature) => cache.put(archiveKeys.creatures, creature),
  });
}

export function useSaveToken() {
  const cache = useCacheWriter();
  return useMutation({
    scope: { id: "save-token" },
    mutationFn: ({ id, draft }: { id: string; draft: TokenItemDraft }) =>
      updateTokenItem(id, draft),
    onSuccess: (token) => cache.put(archiveKeys.tokens, token),
  });
}

export function useSaveObject() {
  const cache = useCacheWriter();
  return useMutation({
    scope: { id: "save-object" },
    mutationFn: ({ id, draft }: { id: string; draft: ObjectItemDraft }) =>
      updateObjectItem(id, draft),
    onSuccess: (item) => cache.put(archiveKeys.objects, item),
  });
}

export function useCreateCreature() {
  const cache = useCacheWriter();
  return useMutation({
    mutationFn: async ({ name, token }: { name: string; token: TokenItem | null }) => {
      const owner = token ?? (await createTokenItem({ name, color: "#e06a52" }));
      cache.put(archiveKeys.tokens, owner);
      const creature = await createCreature({
        name: owner.name,
        system: "ordem-paranormal",
        data: { [LIBRARY_LINK_KEY]: owner.id },
      });
      cache.put(archiveKeys.creatures, creature);
      return { token: owner, creature };
    },
  });
}

export function useCreateTokenFor() {
  const cache = useCacheWriter();
  return useMutation({
    mutationFn: async (creature: Creature) => {
      const token = await createTokenItem({
        name: creature.name,
        imageAssetId: creature.imageAssetId,
      });
      cache.put(archiveKeys.tokens, token);
      const linked = await updateCreature(creature.id, {
        data: { ...creature.data, [LIBRARY_LINK_KEY]: token.id },
      });
      cache.put(archiveKeys.creatures, linked);
      return token;
    },
  });
}

export function useCreateTokens() {
  const cache = useCacheWriter();
  return useMutation({
    mutationFn: async (drafts: { name: string; imageAssetId: string }[]) => {
      const created: TokenItem[] = [];
      for (const draft of drafts) {
        const token = await createTokenItem(draft);
        cache.put(archiveKeys.tokens, token);
        created.push(token);
      }
      return created;
    },
  });
}

export function useCreateObjects() {
  const cache = useCacheWriter();
  return useMutation({
    mutationFn: async (drafts: (ObjectItemDraft & { name: string })[]) => {
      const created: ObjectItem[] = [];
      for (const draft of drafts) {
        const item = await createObjectItem(draft);
        cache.put(archiveKeys.objects, item);
        created.push(item);
      }
      return created;
    },
  });
}

export function useDeleteEntry() {
  const cache = useCacheWriter();
  return useMutation({
    mutationFn: async ({
      token,
      creature,
    }: {
      token: TokenItem | null;
      creature: Creature | null;
    }) => {
      if (creature) {
        await deleteCreature(creature.id);
        cache.drop(archiveKeys.creatures, creature.id);
      }
      if (token) {
        await deleteTokenItem(token.id);
        cache.drop(archiveKeys.tokens, token.id);
      }
    },
  });
}

export function useDeleteObject() {
  const cache = useCacheWriter();
  return useMutation({
    mutationFn: async (id: string) => {
      await deleteObjectItem(id);
      cache.drop(archiveKeys.objects, id);
    },
  });
}
