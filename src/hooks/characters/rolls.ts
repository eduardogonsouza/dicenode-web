import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { listCampaignRolls, listCharacterRolls, rollForCharacter } from "@/api/rolls";
import { mergeRolls, rollDice, rollFromRecord, splitRoll } from "@/utils/dice/dice";
import { isCritical } from "@/utils/characters/sheet";
import {
  isTest,
  planWithMomentBonus,
  resultWithMomentBonus,
  withMomentBonus,
} from "@/utils/dice/momentBonus";
import type { AttackPlan, AttackRoll, RollRecord, RollRequest, RollResult } from "@/types/dice";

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

interface Thrown {
  request: RollRequest;
  label: string | undefined;
}

interface KeptTest {
  result: Promise<RollResult>;
  total?: number;
}

function useKeptTests() {
  const [tests, setTests] = useState<Partial<Record<string, KeptTest>>>({});
  const drop = (label: string) => setTests((current) => ({ ...current, [label]: undefined }));
  return {
    keep: (label: string, result: Promise<RollResult>) => {
      setTests((current) => ({ ...current, [label]: { result } }));
      void result.then(({ total }) =>
        setTests((current) =>
          current[label]?.result === result ? { ...current, [label]: { result, total } } : current,
        ),
      );
    },
    take: (label: string) => {
      drop(label);
      return tests[label]?.result;
    },
    totalOf: (label: string) => tests[label]?.total,
  };
}

export function useMomentBonus({
  toss,
  strike,
}: Pick<ReturnType<typeof useSheetRoll>, "toss" | "strike">) {
  const [bonus, setBonus] = useState(0);
  return {
    bonus,
    setBonus,
    toss: (request: RollRequest) => {
      toss(request, bonus);
      if (isTest(request)) setBonus(0);
    },
    strike: (plan: AttackPlan) => {
      strike(plan, bonus);
      setBonus(0);
    },
  };
}

export function useSheetRoll(characterId: string, recorded: boolean) {
  const client = useQueryClient();
  const [roll, setRoll] = useState<RollResult | null>(null);
  const [attack, setAttack] = useState<AttackRoll | null>(null);
  const kept = useKeptTests();
  const rollOnServer = async (request: RollRequest) => {
    const saved = await Promise.all(
      splitRoll(request).map((part) => rollForCharacter(characterId, part)),
    );
    return mergeRolls(request, saved.map(rollFromRecord));
  };
  const record = useMutation({
    mutationFn: ({ request }: Thrown) => rollOnServer(request),
    onSuccess: () => void client.invalidateQueries({ queryKey: rollKeys.all }),
  });
  const throwDice = ({ request, label }: Thrown) => {
    const result = recorded
      ? record.mutateAsync({ request, label }).catch(() => unrecorded(request))
      : Promise.resolve(rollDice(request));
    if (label && isTest(request)) kept.keep(label, result);
    void result.then(setRoll);
  };
  const settle = (request: RollRequest): Promise<RollResult> =>
    recorded
      ? rollOnServer(request).catch(() => unrecorded(request))
      : Promise.resolve(rollDice(request));
  const strike = async (asked: AttackPlan, bonus: number) => {
    const plan = planWithMomentBonus(asked, bonus);
    const rolled = kept.take(asked.test.label ?? "");
    const test = rolled ? resultWithMomentBonus(await rolled, bonus) : await settle(plan.test);
    const critical = isCritical(test, plan.threat);
    const damage = critical ? plan.critical : plan.damage;
    const result = {
      plan,
      test,
      damage: damage && (await settle(damage)),
      critical,
    };
    setRoll(null);
    setAttack(result);
    void client.invalidateQueries({ queryKey: rollKeys.all });
  };
  return {
    roll,
    attack,
    toss: (asked: RollRequest, bonus = 0) => {
      setAttack(null);
      throwDice({ request: withMomentBonus(asked, bonus), label: asked.label });
    },
    strike: (plan: AttackPlan, bonus = 0) => void strike(plan, bonus),
    clear: () => {
      setRoll(null);
      setAttack(null);
    },
    pending: record.isPending,
    delivered: record.isSuccess,
    failed: record.isError,
    testTotal: (plan: AttackPlan) => kept.totalOf(plan.test.label ?? ""),
    retry: () => record.variables && throwDice(record.variables),
  };
}
