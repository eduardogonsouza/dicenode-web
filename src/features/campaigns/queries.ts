import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { getTabletop, listCampaigns, listInvites, listMembers, listTrashedTabletops } from "./api";

export const queryKeys = {
  campaigns: ["campaigns"],
  trashedCampaigns: ["trash", "campaigns"],
  trashedTabletops: ["trash", "tabletops"],
  tabletop: (id: string | null) => ["tabletop", id],
  members: (campaignId: string) => ["members", campaignId],
  invites: (campaignId: string) => ["invites", campaignId],
} as const;

export function useCampaigns() {
  return useQuery({ queryKey: queryKeys.campaigns, queryFn: () => listCampaigns() });
}

export function useTrashedCampaigns() {
  return useQuery({ queryKey: queryKeys.trashedCampaigns, queryFn: () => listCampaigns(true) });
}

export function useTrashedTabletops() {
  return useQuery({ queryKey: queryKeys.trashedTabletops, queryFn: listTrashedTabletops });
}

export function useTabletop(id: string | null) {
  return useQuery({
    queryKey: queryKeys.tabletop(id),
    queryFn: id ? () => getTabletop(id) : skipToken,
  });
}

export function useMembers(campaignId: string) {
  return useQuery({
    queryKey: queryKeys.members(campaignId),
    queryFn: () => listMembers(campaignId),
    enabled: campaignId !== "",
  });
}

export function useInvites(campaignId: string) {
  return useQuery({
    queryKey: queryKeys.invites(campaignId),
    queryFn: () => listInvites(campaignId),
  });
}

export function useAction<TInput, TResult>(
  action: (input: TInput) => Promise<TResult>,
  invalidates: readonly QueryKey[],
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () =>
      Promise.all(invalidates.map((queryKey) => client.invalidateQueries({ queryKey }))),
  });
}
