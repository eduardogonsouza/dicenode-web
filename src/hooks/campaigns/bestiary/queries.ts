import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { archiveKeys } from "@/hooks/archive/queries";
import {
  createCampaignEntry,
  detachCampaignEntry,
  getCampaignBestiary,
  linkCampaignEntry,
  unlinkCampaignEntry,
  type CampaignEntryKind,
} from "@/api/campaignBestiary";

interface EntryTarget {
  kind: CampaignEntryKind;
  id: string;
}

export function useCampaignBestiary(campaignId: string | null, enabled = true) {
  return useQuery({
    queryKey: archiveKeys.campaign(campaignId ?? ""),
    queryFn: campaignId && enabled ? () => getCampaignBestiary(campaignId) : skipToken,
  });
}

function useEntryAction<T, V>(campaignId: string, run: (variables: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSettled: () => client.invalidateQueries({ queryKey: archiveKeys.campaign(campaignId) }),
  });
}

export function useCampaignEntryActions(campaignId: string) {
  return {
    create: useEntryAction(
      campaignId,
      ({ kind, name }: { kind: CampaignEntryKind; name: string }) =>
        createCampaignEntry(campaignId, kind, { name }),
    ),
    link: useEntryAction(campaignId, ({ kind, id }: EntryTarget) =>
      linkCampaignEntry(campaignId, kind, id),
    ),
    unlink: useEntryAction(campaignId, ({ kind, id }: EntryTarget) =>
      unlinkCampaignEntry(campaignId, kind, id),
    ),
    detach: useEntryAction(campaignId, ({ kind, id }: EntryTarget) =>
      detachCampaignEntry(campaignId, kind, id),
    ),
  };
}
