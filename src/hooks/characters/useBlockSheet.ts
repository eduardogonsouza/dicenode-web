import { useState, type SetStateAction } from "react";
import {
  FANTASY_READER,
  FREE_READER,
  SURVIVAL_READER,
  type BlockReader,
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

function withVersion<T extends BlockSheet>(sheet: T, versionOf: BlockReader<T>["versionOf"]): T {
  const v = versionOf?.(sheet) ?? sheet.v;
  return v === sheet.v ? sheet : { ...sheet, v };
}

export function useBlockSession<T extends BlockSheet>(
  record: CharacterRecord,
  reader: BlockReader<T>,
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
    setData: (action: SetStateAction<T>) =>
      setLocal((current) =>
        withVersion(typeof action === "function" ? action(current) : action, reader.versionOf),
      ),
    changeBars,
    unsaved: session.unsaved || waiting.some((diff) => touches(local, diff)),
  };
}

export function useFreeSheet(record: CharacterRecord) {
  return useBlockSession(record, FREE_READER);
}

export type FreeSheetSession = ReturnType<typeof useFreeSheet>;

export function useSurvivalSheet(record: CharacterRecord) {
  return useBlockSession(record, SURVIVAL_READER);
}

export type SurvivalSheetSession = ReturnType<typeof useSurvivalSheet>;

export function useFantasySheet(record: CharacterRecord) {
  return useBlockSession(record, FANTASY_READER);
}

export type FantasySheetSession = ReturnType<typeof useFantasySheet>;
