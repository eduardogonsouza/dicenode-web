import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { listCampaignRolls, listCharacterRolls, rollForCharacter } from "@/api/rolls";
import { rollDice, rollFromRecord } from "@/utils/dice/dice";
import type { RollRequest, RollResult } from "@/types/dice";

export const rollKeys = {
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
  };
}
