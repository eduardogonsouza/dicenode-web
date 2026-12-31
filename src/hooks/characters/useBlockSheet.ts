import { useState, type SetStateAction } from "react";
import {
  BLOCK_READER,
  FANTASY_READER,
  SURVIVAL_READER,
  type SheetReader,
} from "@/hooks/characters/useVitalsPatch";
import { useSavedSheet } from "@/hooks/characters/useCharacterSheet";
import { applyBarsDiff } from "@/utils/systems/blockSheet";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";
import type { BlockSheet } from "@/types/blockSheet";
import type { CharacterRecord } from "@/types/character";

const limitsOf = (sheet: BlockSheet) => JSON.stringify(sheet.bars.map(({ id, max }) => [id, max]));

const touches = (sheet: BlockSheet, diff: VitalsDiff) =>
  Object.keys({ ...diff.bars, ...diff.tempBars }).every((id) =>
    sheet.bars.some((bar) => bar.id === id),
  );

export function useBlockSession<T extends BlockSheet>(
  record: CharacterRecord,
  reader: SheetReader<T, null>,
) {
  const [waiting, setWaiting] = useState<readonly VitalsDiff[]>([]);
  const { local, live, setLocal, stored, vitals, settled, ...session } = useSavedSheet(
    record,
    reader,
    (saved, push) => {
      waiting.filter((diff) => touches(saved, diff)).forEach((diff) => push(diff));
      setWaiting((current) => current.filter((diff) => !touches(saved, diff)));
    },
  );

  const changeBars = (diff: VitalsDiff) => {
    if (session.locked) {
      return;
    }
    if (settled || limitsOf(local) === limitsOf(live)) {
      vitals.push(diff);
    } else {
      setWaiting((current) => [...current, diff]);
    }
  };

  return {
    ...session,
    data: waiting.reduce<T>(applyBarsDiff, stored),
    stored,
    setData: (action: SetStateAction<T>) => setLocal(action),
    changeBars,
    unsaved: session.unsaved || waiting.some((diff) => touches(local, diff)),
  };
}

export function useBlockSheet(record: CharacterRecord) {
  return useBlockSession(record, BLOCK_READER);
}

export type BlockSheetSession = ReturnType<typeof useBlockSheet>;

export function useSurvivalSheet(record: CharacterRecord) {
  return useBlockSession(record, SURVIVAL_READER);
}

export type SurvivalSheetSession = ReturnType<typeof useSurvivalSheet>;

export function useFantasySheet(record: CharacterRecord) {
  return useBlockSession(record, FANTASY_READER);
}

export type FantasySheetSession = ReturnType<typeof useFantasySheet>;
