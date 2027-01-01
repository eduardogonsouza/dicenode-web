import { useRef, useState } from "react";
import { toastUndo } from "@/components/Toaster";
import { useCampaignRule } from "@/hooks/campaigns/queries";
import type { useSheetRoll } from "@/hooks/characters/rolls";
import type { FantasySheetSession } from "@/hooks/characters/useBlockSheet";
import type {
  Ability,
  D20Roll,
  FantasyAttack,
  FantasySheet,
  FantasySpell,
  SpellRoll,
  Stance,
} from "@/types/fantasy";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";
import { labelWith } from "@/utils/dice/momentBonus";
import { toggled } from "@/utils/systems/conditionEffect";
import { barsUndo, barValues, rollRequest } from "@/utils/systems/blockSheet";
import {
  conditionSummary,
  fantasyConditionRoll,
  mixStances,
} from "@/utils/systems/fantasy/conditions";
import {
  criticalDamage,
  d20Request,
  deathSave,
  longRest,
  modifier,
  setSlots,
  shortRest,
  spellDice,
  withSpentFrom,
} from "@/utils/systems/fantasy/rules";
import { circleName } from "@/utils/systems/fantasy/labels";
import { LIFE } from "@/utils/systems/fantasy/schema";

const isEmpty = (diff: VitalsDiff) => Object.keys(diff).length === 0;

export function useFantasyPlay(
  {
    record,
    data,
    setData,
    changeBars,
  }: Pick<FantasySheetSession, "record" | "data" | "setData" | "changeBars">,
  rolling: ReturnType<typeof useSheetRoll>,
) {
  const criticalRule = useCampaignRule(record.campaignId, record.system, "critico");
  const [stance, setStance] = useState<Stance>("normal");
  const [ignored, setIgnored] = useState<readonly string[]>([]);
  const busy = useRef(false);
  const life = barValues(data)[0]?.current ?? 0;

  const changeLife = (diff: VitalsDiff) => {
    const { passed, failed } = data.deathSaves;
    if ((diff.bars?.[LIFE] ?? 0) > 0 && passed + failed > 0) {
      setData((current) => ({ ...current, deathSaves: { passed: 0, failed: 0 } }));
    }
    changeBars(diff);
  };

  const rest = (rested: (sheet: FantasySheet) => FantasySheet, done: string) => {
    const before = data;
    const after = rested(before);
    const forward = barsUndo(after, before);
    const back = barsUndo(before, after);
    setData((current) => withSpentFrom(current, after));
    if (!isEmpty(forward)) changeBars(forward);
    toastUndo(done, () => {
      setData((current) => withSpentFrom(current, before));
      if (!isEmpty(back)) changeBars(back);
    });
  };

  const d20 = (bonus: number, label: string, roll: D20Roll, ability: Ability | null) => {
    const felt = data.conditions.filter((name) => !ignored.includes(name));
    const effect = fantasyConditionRoll(felt, roll, ability);
    const mixed = mixStances(stance, effect.stance);
    const cancelled = stance === "advantage" && mixed === "normal" ? ["anula a vantagem"] : [];
    setStance("normal");
    setIgnored([]);
    return d20Request(
      bonus + effect.modifier,
      mixed,
      labelWith(label, [...effect.reasons, ...cancelled]),
    );
  };

  const once = async (action: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    await action();
    busy.current = false;
  };

  const spellRoll = (spell: FantasySpell, roll: SpellRoll, circle: number) => {
    const request = rollRequest({
      id: "",
      name: `${spell.name} · ${roll.name}`,
      dice: spellDice(data, spell, roll, circle),
    });
    if (request) rolling.toss({ ...request, mode: "sum" });
  };

  const spendSlot = (index: number, amount: 1 | -1) =>
    setData((current) =>
      setSlots(current, index, { spent: (current.slots[index]?.spent ?? 0) + amount }),
    );

  return {
    stance,
    setStance,
    life,
    changeLife,
    pending: rolling.pending,
    hints: data.conditions.flatMap((name) => {
      const summary = conditionSummary(name);
      return summary ? [{ name, text: `${name}: ${summary}` }] : [];
    }),
    ignored,
    toggleIgnored: (name: string) => setIgnored((names) => toggled(names, name)),
    test: (bonus: number, label: string, roll: D20Roll, ability: Ability | null = null) =>
      rolling.toss(d20(bonus, label, roll, ability)),
    critical: (dice: string) => criticalDamage(dice, criticalRule),
    damage: ({ name, damage, damageType }: FantasyAttack, critical: boolean) => {
      const request = rollRequest({
        id: "",
        name: `${critical ? "Crítico" : "Dano"} · ${name}${damageType && ` (${damageType})`}`,
        dice: critical ? criticalDamage(damage, criticalRule) : damage,
      });
      if (request) rolling.toss({ ...request, mode: "sum" });
    },
    spellRoll,
    castSpell: (spell: FantasySpell, circle: number) => {
      spendSlot(circle - 1, 1);
      toastUndo(`${spell.name}: 1 espaço de ${circleName(circle)} gasto.`, () =>
        spendSlot(circle - 1, -1),
      );
      const [roll] = spell.rolls;
      if (roll) spellRoll(spell, roll, circle);
    },
    shortRest: () => rest(shortRest, "Descanso curto feito."),
    longRest: () => rest(longRest, "Descanso longo feito."),
    spendHitDie: () =>
      once(async () => {
        const constitution = modifier(data.abilities.con);
        const { size } = data.hitDice;
        setData((current) => ({
          ...current,
          hitDice: { ...current.hitDice, spent: current.hitDice.spent + 1 },
        }));
        const { total } = await rolling.cast({
          sides: size,
          count: 1,
          modifier: constitution,
          mode: "sum",
          label: "Dado de vida",
        });
        if (total > 0) changeLife({ bars: { [LIFE]: total } });
      }),
    deathSave: () =>
      once(async () => {
        const rolled = await rolling.cast(d20(0, "Teste contra a morte", "save", null));
        const { wakes, ...marks } = deathSave(
          data.deathSaves,
          rolled.total - rolled.modifier,
          rolled.modifier,
        );
        setData((current) => ({ ...current, deathSaves: marks }));
        if (wakes) changeBars({ bars: { [LIFE]: 1 } });
      }),
  };
}

export type FantasyPlay = ReturnType<typeof useFantasyPlay>;
