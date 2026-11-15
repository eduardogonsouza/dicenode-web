import { useMutation, useQueryClient } from "@tanstack/react-query";
import { characterKeys } from "@/features/characters/queries";
import type { HomebrewDraft } from "@/types/homebrew";
import { createHomebrew, deleteHomebrew, updateHomebrew } from "./api";

export function useHomebrewActions(campaignId: string) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: characterKeys.catalog(campaignId) });
  return {
    create: useMutation({
      mutationFn: (draft: HomebrewDraft) => createHomebrew(campaignId, draft),
      onSettled: refresh,
    }),
    update: useMutation({
      scope: { id: `homebrew:${campaignId}` },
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
