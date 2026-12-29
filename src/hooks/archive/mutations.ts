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
  getCreature,
  updateCreature,
  updateObjectItem,
  updateTokenItem,
} from "@/api/archive";
import { createCampaignEntry } from "@/api/campaignBestiary";
import { whenFree } from "@/api/whenFree";
import { useDeleteWithUndo } from "@/hooks/useDeleteWithUndo";
import { cacheKeyFor } from "@/utils/archive/cacheKey";
import { LIBRARY_LINK_KEY } from "@/utils/archive/entries";
import type { CreatureTransfer } from "@/utils/transfer/bestiary";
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

interface CreatureCopy {
  creature: Creature;
  token: TokenItem | null;
  name: string;
  data: Record<string, unknown>;
  notes: string | null;
}

function tokenLook(token: TokenItem | null, creature: Creature): TokenItemDraft {
  if (!token) {
    return { imageAssetId: creature.imageAssetId };
  }
  const { color, frame, opacity, defaultSize, rotation, mirrorX, mirrorY, showLabel } = token;
  const { imageAssetId, variantAssetIds } = token;
  return {
    color,
    frame,
    opacity,
    defaultSize,
    rotation,
    mirrorX,
    mirrorY,
    showLabel,
    imageAssetId,
    variantAssetIds,
  };
}

async function saveInCampaign(campaignId: string, { name, data, notes, look }: CreatureTransfer) {
  const made = await whenFree(() => createCampaignEntry(campaignId, "creatures", { name }));
  if (!made.token || !made.creature) {
    throw new Error("a criatura da campanha veio incompleta");
  }
  const { token, creature } = made;
  try {
    return {
      token: await whenFree(() => updateTokenItem(token.id, look)),
      creature: await whenFree(() =>
        updateCreature(creature.id, {
          data: { ...data, [LIBRARY_LINK_KEY]: token.id },
          notes,
        }),
      ),
    };
  } catch (failure) {
    await whenFree(() => deleteCreature(creature.id)).catch(() => undefined);
    await whenFree(() => deleteTokenItem(token.id)).catch(() => undefined);
    throw failure;
  }
}

async function saveInBestiary({ name, data, notes, look }: CreatureTransfer) {
  const token = await whenFree(() => createTokenItem({ ...look, name }));
  try {
    const creature = await whenFree(() =>
      createCreature({
        name,
        system: "ordem-paranormal",
        data: { ...data, [LIBRARY_LINK_KEY]: token.id },
        notes,
      }),
    );
    return { token, creature };
  } catch (failure) {
    await whenFree(() => deleteTokenItem(token.id)).catch(() => undefined);
    throw failure;
  }
}

export const saveCreature = (campaignId: string | null, creature: CreatureTransfer) =>
  campaignId ? saveInCampaign(campaignId, creature) : saveInBestiary(creature);

export function useDuplicateCreature() {
  const cache = useCacheWriter();
  return useMutation({
    mutationFn: ({ creature, token, name, data, notes }: CreatureCopy) =>
      saveCreature(creature.campaignId, { name, data, notes, look: tokenLook(token, creature) }),
    onSuccess: ({ token, creature }) => {
      cache.put(archiveKeys.tokens, token);
      cache.put(archiveKeys.creatures, creature);
    },
  });
}

export function useAdoptToken() {
  const cache = useCacheWriter();
  return useMutation({
    scope: { id: "save-creature" },
    mutationFn: async ({ creatureId, tokenId }: { creatureId: string; tokenId: string }) => {
      const { data } = await getCreature(creatureId);
      return updateCreature(creatureId, { data: { ...data, [LIBRARY_LINK_KEY]: tokenId } });
    },
    onSuccess: (creature) => cache.put(archiveKeys.creatures, creature),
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

const ARCHIVE_LISTS = [["archive"]];

export function useDeleteEntry() {
  const deleteLater = useDeleteWithUndo();
  return (
    message: string,
    { token, creature }: { token: TokenItem | null; creature: Creature | null },
  ) =>
    deleteLater({
      message,
      ids: [creature?.id, token?.id].filter((id): id is string => Boolean(id)),
      keys: ARCHIVE_LISTS,
      commit: async () => {
        if (creature) await deleteCreature(creature.id);
        if (token) await deleteTokenItem(token.id);
      },
    });
}

export function useDeleteObject() {
  const deleteLater = useDeleteWithUndo();
  return (message: string, id: string) =>
    deleteLater({ message, ids: [id], keys: ARCHIVE_LISTS, commit: () => deleteObjectItem(id) });
}
