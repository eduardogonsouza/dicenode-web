import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { answerSession, getSession, scheduleSession } from "@/api/campaigns";
import { describeError } from "@/api/describeError";
import { queryKeys } from "@/hooks/campaigns/queries";
import { upcomingSession } from "@/utils/campaigns/session";
import type { Campaign, CampaignSession } from "@/types/campaigns";

const ANSWER_MESSAGES = { no_session: "O mestre tirou o dia da sessão." };

export function useCampaignSession(campaign: Campaign) {
  const client = useQueryClient();
  const queryKey = queryKeys.session(campaign.id);
  const query = useQuery({
    queryKey,
    queryFn: () => getSession(campaign.id),
    enabled: upcomingSession(campaign.nextSessionAt) !== null,
  });
  const keep = (session: CampaignSession) => {
    client.setQueryData(queryKey, session);
    return client.invalidateQueries({ queryKey: queryKeys.campaigns });
  };
  const schedule = useMutation({
    mutationFn: (at: string | null) => scheduleSession(campaign.id, at),
    onSuccess: keep,
  });
  const answer = useMutation({
    mutationFn: (going: boolean) => answerSession(campaign.id, going),
    onSuccess: (session) => client.setQueryData(queryKey, session),
    onError: (error) => {
      toast.error(describeError(error, ANSWER_MESSAGES));
      void client.invalidateQueries({ queryKey: queryKeys.campaigns });
      void client.invalidateQueries({ queryKey });
    },
  });
  return {
    at: upcomingSession(query.data ? query.data.at : campaign.nextSessionAt),
    answers: query.data?.answers,
    failure: query.error,
    retry: () => void query.refetch(),
    schedule,
    answer,
  };
}
