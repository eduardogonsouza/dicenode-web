import { useRef, useState } from "react";
import { toast } from "sonner";
import { useCampaignRule } from "@/hooks/campaigns/queries";
import type { useSheetRoll } from "@/hooks/characters/rolls";
import type { SurvivalSheetSession } from "@/hooks/characters/useBlockSheet";
import type { Supply, SurvivalSkill, SurvivalWeapon } from "@/types/survival";
import { MAX_ROLLS } from "@/utils/dice/dice";
import { labelWith } from "@/utils/dice/momentBonus";
import { survivalConditionRoll } from "@/utils/systems/survival/conditions";
import {
  labelOf,
  lostControl,
  outburst,
  OUTBURST_LABEL,
  tensionOf,
  tensionRise,
  testRequest,
  weaponDamage,
} from "@/utils/systems/survival/rules";

export interface TestChoice {
  adjust: number;
  ignored: readonly string[];
}

export function useSurvivalRoll(
  {
    record,
    data,
    setData,
    changeBars,
  }: Pick<SurvivalSheetSession, "record" | "data" | "setData" | "changeBars">,
  rolling: ReturnType<typeof useSheetRoll>,
) {
  const pushRule = useCampaignRule(record.campaignId, record.system, "insistir");
  const { roll, pending } = rolling;
  const [weapon, setWeapon] = useState<SurvivalWeapon | null>(null);
  const [pushedId, setPushedId] = useState<string | null>(null);
  const answered = useRef(new Set<string>());
  const spending = useRef(false);

  const changeTension = (delta: number) => {
    if (delta !== 0) changeBars({ bars: { tensao: delta } });
  };
  const once = (key: string) => {
    if (answered.current.has(key)) return false;
    answered.current.add(key);
    return true;
  };

  const counted = roll?.mode === "count-sixes";
  const lost = roll ? lostControl(roll) : 0;
  const pushStays = pushRule === "fica";
  const rise = tensionRise(data, pushRule);

  const push = () => {
    if (!roll || !once(`push:${roll.id}`)) return;
    setPushedId(roll.id);
    changeTension(rise);
    rolling.push(roll, roll.rolls.length < MAX_ROLLS ? rise : 0).catch(() => {
      changeTension(-rise);
      toast("Este teste já foi forçado.");
    });
  };

  const seeOutburst = () => {
    if (!roll || !once(`lost:${roll.id}`)) return;
    rolling.toss({ sides: 6, count: 1, modifier: lost, mode: "sum", label: OUTBURST_LABEL });
    changeTension(-1);
  };

  return {
    weapon:
      counted && weapon ? { name: weapon.name, damage: weaponDamage(weapon, roll.total) } : null,
    outburst: roll?.label?.startsWith(OUTBURST_LABEL) ? outburst(roll.total) : null,
    canPush: counted && !roll.pushedFrom && roll.id !== pushedId,
    rise,
    pushStays,
    lost,
    pending,
    push,
    seeOutburst,
    test: (
      skill: SurvivalSkill,
      { adjust, ignored }: TestChoice,
      used: SurvivalWeapon | null = null,
    ) => {
      const felt = data.conditions.filter((name) => !ignored.includes(name));
      const effect = survivalConditionRoll(felt, skill);
      const name = labelOf(data, skill);
      setWeapon(used);
      rolling.toss({
        ...testRequest(data, skill, adjust, effect.adjust),
        label: labelWith(used ? `${used.name} · ${name}` : name, effect.reasons),
      });
    },
    spend: async ({ id, name, level }: Supply) => {
      if (level === 0 || spending.current) return;
      spending.current = true;
      const { total } = await rolling.cast({
        sides: 6,
        count: level,
        mode: "count-ones",
        label: name,
      });
      setData((current) => ({
        ...current,
        supplies: current.supplies.map((supply) =>
          supply.id === id ? { ...supply, level: Math.max(0, supply.level - total) } : supply,
        ),
      }));
      spending.current = false;
    },
    calm: () => {
      if (tensionOf(data) > 0) changeTension(-1);
    },
  };
}

export type SurvivalRolls = ReturnType<typeof useSurvivalRoll>;
