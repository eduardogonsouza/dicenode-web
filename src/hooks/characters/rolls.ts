import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { listCampaignRolls, listCharacterRolls, rollForCharacter } from "@/api/rolls";
import { rollDice, rollFromRecord } from "@/utils/dice/dice";
import type { RollRecord, RollRequest, RollResult } from "@/types/dice";

const rollKeys = {
  all: ["rolls"],
  character: (characterId: string) => ["rolls", "character", characterId],
  campaign: (campaignId: string | null) => ["rolls", "campaign", campaignId],
} as const;

export function useCharacterRolls(characterId: string) {
  return useQuery({
    queryKey: rollKeys.character(characterId),
    queryFn: () => listCharacterRolls(characterId),
  });
}

export function useCampaignRolls(campaignId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: rollKeys.campaign(campaignId),
    queryFn: campaignId && enabled ? () => listCampaignRolls(campaignId) : skipToken,
  });
}

const ARRIVING_REFETCH_MS = 4000;

export function useArrivingRolls(
  campaignId: string | null,
  ignoredUserId: string | null,
  onArrive: (rolls: RollRecord[]) => void,
) {
  const { data } = useQuery({
    queryKey: rollKeys.campaign(campaignId),
    queryFn: campaignId ? () => listCampaignRolls(campaignId) : skipToken,
    refetchInterval: ARRIVING_REFETCH_MS,
    refetchIntervalInBackground: false,
  });
  const seen = useRef<Set<string> | null>(null);
  const announce = useEffectEvent(onArrive);
  useEffect(() => {
    if (!data) {
      return;
    }
    const known = seen.current;
    seen.current = new Set(data.map((roll) => roll.id));
    if (!known) {
      return;
    }
    const fresh = data.filter((roll) => !known.has(roll.id) && roll.userId !== ignoredUserId);
    if (fresh.length > 0) {
      announce(fresh.reverse());
    }
  }, [data, ignoredUserId]);
}

function unrecorded(request: RollRequest): RollResult {
  const label = [request.label, "fora do histórico"].filter(Boolean).join(" · ");
  return rollDice({ ...request, label });
}

export function useSheetRoll(characterId: string, recorded: boolean) {
  const client = useQueryClient();
  const [roll, setRoll] = useState<RollResult | null>(null);
  const record = useMutation({
    mutationFn: (request: RollRequest) => rollForCharacter(characterId, request),
    onSuccess: (saved) => {
      setRoll(rollFromRecord(saved));
      void client.invalidateQueries({ queryKey: rollKeys.all });
    },
    onError: (_error, request) => setRoll(unrecorded(request)),
  });
  return {
    roll,
    toss: (request: RollRequest) =>
      recorded ? record.mutate(request) : setRoll(rollDice(request)),
    clear: () => setRoll(null),
    pending: record.isPending,
    delivered: record.isSuccess,
    failed: record.isError,
    retry: () => record.variables && record.mutate(record.variables),
  };
}
