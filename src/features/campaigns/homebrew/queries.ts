import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { characterKeys } from "@/features/characters/queries";
import type { HomebrewDraft } from "@/types/homebrew";
import { createHomebrew, deleteHomebrew, listHomebrew, updateHomebrew } from "./api";

export const homebrewKey = (campaignId: string) => ["homebrew", campaignId] as const;

export function useHomebrew(campaignId: string) {
  return useQuery({ queryKey: homebrewKey(campaignId), queryFn: () => listHomebrew(campaignId) });
}

export function useHomebrewActions(campaignId: string) {
  const client = useQueryClient();
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: homebrewKey(campaignId) }),
      client.invalidateQueries({ queryKey: characterKeys.catalog(campaignId) }),
    ]);
  return {
    create: useMutation({
      mutationFn: (draft: HomebrewDraft) => createHomebrew(campaignId, draft),
      onSettled: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, draft }: { id: string; draft: Omit<HomebrewDraft, "kind"> }) =>
        updateHomebrew(campaignId, id, draft),
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteHomebrew(campaignId, id),
      onSettled: refresh,
    }),
  };
}
