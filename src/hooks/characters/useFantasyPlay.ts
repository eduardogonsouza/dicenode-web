import { useRef, useState } from "react";
import { toastUndo } from "@/components/Toaster";
import type { useSheetRoll } from "@/hooks/characters/rolls";
import type { FantasySheetSession } from "@/hooks/characters/useBlockSheet";
import type { FantasyAttack, FantasySheet, FantasySpell, SpellRoll, Stance } from "@/types/fantasy";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";
import { barsUndo, barValues, rollRequest } from "@/utils/systems/blockSheet";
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
  { data, setData, changeBars }: Pick<FantasySheetSession, "data" | "setData" | "changeBars">,
  rolling: ReturnType<typeof useSheetRoll>,
) {
  const [stance, setStance] = useState<Stance>("normal");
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
    test: (bonus: number, label: string) => {
      rolling.toss(d20Request(bonus, stance, label));
      setStance("normal");
    },
    damage: ({ name, damage }: FantasyAttack, critical: boolean) => {
      const request = rollRequest({
        id: "",
        name: `${critical ? "Crítico" : "Dano"} · ${name}`,
        dice: critical ? criticalDamage(damage) : damage,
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
        const request = d20Request(0, stance, "Teste contra a morte");
        setStance("normal");
        const { total } = await rolling.cast(request);
        const { wakes, ...marks } = deathSave(data.deathSaves, total);
        setData((current) => ({ ...current, deathSaves: marks }));
        if (wakes) changeBars({ bars: { [LIFE]: 1 } });
      }),
  };
}

export type FantasyPlay = ReturnType<typeof useFantasyPlay>;
