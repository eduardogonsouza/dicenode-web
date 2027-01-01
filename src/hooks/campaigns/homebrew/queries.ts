import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { characterKeys } from "@/hooks/characters/queries";
import type { HomebrewDraft } from "@/types/ordem";
import {
  createHomebrew,
  deleteHomebrew,
  listHomebrew,
  updateHomebrew,
} from "@/api/campaignHomebrew";

export function useHomebrewEntries(campaignId: string | null, enabled = true) {
  return useQuery({
    queryKey: [...characterKeys.catalog(campaignId), "homebrew"],
    queryFn: campaignId && enabled ? () => listHomebrew(campaignId) : skipToken,
  });
}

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
