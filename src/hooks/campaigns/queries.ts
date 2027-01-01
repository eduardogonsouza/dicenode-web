import { DEFAULT_SYSTEM, ruleOf } from "@/utils/systems/systems";
import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import {
  getTabletop,
  listCampaigns,
  listInvites,
  listMembers,
  listTrashedTabletops,
} from "@/api/campaigns";
import { campaignResource } from "@/utils/campaigns/resource";
import { CAMPAIGN_PARAM, scopeCampaign } from "@/utils/campaigns/scope";

export const queryKeys = {
  campaigns: ["campaigns"],
  trashedCampaigns: ["trash", "campaigns"],
  trashedTabletops: ["trash", "tabletops"],
  tabletop: (id: string | null) => ["tabletop", id],
  scenes: (tabletopId: string | null) => ["tabletop", tabletopId, "scenes"],
  members: (campaignId: string) => ["members", campaignId],
  invites: (campaignId: string) => ["invites", campaignId],
  session: (campaignId: string) => ["campaign-session", campaignId],
  tasks: (campaignId: string) => ["campaign-tasks", campaignId],
} as const;

const COVER_LINK_REFRESH_MS = 50 * 60 * 1000;

export function useCampaigns(enabled = true) {
  return useQuery({
    queryKey: queryKeys.campaigns,
    queryFn: () => listCampaigns(),
    refetchInterval: COVER_LINK_REFRESH_MS,
    enabled,
  });
}

export function useCampaignResource(campaignId: string | null) {
  const { data, isLoading } = useCampaigns(campaignId !== null);
  return { resource: campaignResource(data, campaignId), isLoading };
}

export function useCampaignRule(campaignId: string | null, system: string, key: string): string {
  const { data } = useCampaigns(campaignId !== null);
  const campaign = data?.find(({ id }) => id === campaignId);
  return ruleOf(campaign ?? { system, rules: {} }, key);
}

export function useCampaignSystem(campaignId: string | null): string {
  const { data } = useCampaigns(campaignId !== null);
  return data?.find(({ id }) => id === campaignId)?.system ?? DEFAULT_SYSTEM;
}

export function useCampaign(campaignId: string) {
  const query = useCampaigns();
  return { campaign: query.data?.find(({ id }) => id === campaignId), query };
}

export function useCampaignScope() {
  const [params] = useSearchParams();
  const campaigns = useCampaigns();
  return scopeCampaign(params.get(CAMPAIGN_PARAM), campaigns.data);
}

export function useScopePending() {
  const [params] = useSearchParams();
  const campaigns = useCampaigns();
  return params.has(CAMPAIGN_PARAM) && campaigns.isPending;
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
    enabled: campaignId !== "",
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
