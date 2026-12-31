import { useState } from "react";
import { toast } from "sonner";
import { useArrivingRolls } from "@/hooks/characters/rolls";
import type { RollRecord, RollRequest, RollResult } from "@/types/dice";
import { threatRoll } from "@/utils/characters/sheet";
import { formatExpression, MAX_ROLLS, rollFromRecord, totalText } from "@/utils/dice/dice";
import { useSession } from "@/utils/session/store";
import { usePlayerRollAlerts } from "@/utils/tabletop/editor/preferences";

function announceRolls(records: RollRecord[]) {
  const [only] = records;
  if (only && records.length === 1) {
    toast(`${only.characterName}: ${totalText(only)}`, { description: only.label ?? undefined });
    return;
  }
  toast(`${records.length} rolagens novas`, {
    description: records
      .map((record) => `${record.characterName} ${totalText(record)}`)
      .join(" · "),
  });
}

export function useTableRolls(campaignId: string | null, onRolled: () => void) {
  const [rolls, setRolls] = useState<RollResult[]>([]);
  const session = useSession();
  const playerRollAlerts = usePlayerRollAlerts();

  const keepRoll = (result: RollResult) =>
    setRolls((current) => [result, ...current].slice(0, MAX_ROLLS));

  const roll = (request: RollRequest, damageText?: string) => {
    const result = { ...threatRoll(request), damageText };
    keepRoll(result);
    onRolled();
    return result;
  };

  useArrivingRolls(campaignId, session?.profile.id ?? null, (records) => {
    records.forEach((record) => {
      const result = rollFromRecord(record);
      keepRoll({
        ...result,
        label: `${record.characterName} · ${result.label ?? formatExpression(result)}`,
      });
    });
    if (playerRollAlerts) {
      announceRolls(records);
    }
  });

  return { rolls, roll };
}
