import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { patchVitals } from "@/api/characters";
import { characterKeys } from "@/hooks/characters/queries";
import { useDebouncedSave } from "@/hooks/useDebouncedSave";
import { normalizeCharacter } from "@/utils/characters/normalize";
import {
  applyVitalsDiff,
  capHeals,
  isEmptyVitalsDiff,
  mergeVitalsDiff,
  needsOwnRequest,
  type SheetVitals,
  type VitalsDiff,
} from "@/utils/characters/vitalsDiff";
import { applyBarsDiff, capBars, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { freeVersion, normalizeFreeSheet } from "@/utils/systems/free/schema";
import type { FreeSheet } from "@/types/freeSheet";
import { normalizeSurvivalSheet, survivalVersion } from "@/utils/systems/survival/schema";
import type { SurvivalSheet } from "@/types/survival";
import { fantasyVersion, normalizeFantasySheet } from "@/utils/systems/fantasy/schema";
import type { FantasySheet } from "@/types/fantasy";
import type { BlockSheet } from "@/types/blockSheet";
import type { CharacterData, CharacterRecord, CharacterVitals } from "@/types/character";

const VITALS_DELAY_MS = 300;

export interface SheetReader<T extends SheetVitals, M> {
  read: (data: unknown) => { data: T; readOnly: boolean };
  apply: (sheet: T, diff: VitalsDiff) => T;
  cap: (sheet: T, diff: VitalsDiff, max: M | null) => VitalsDiff;
}

export interface BlockReader<T extends BlockSheet> extends SheetReader<T, null> {
  versionOf?: (sheet: T) => number;
}

export const ORDEM_READER: SheetReader<CharacterData, CharacterVitals> = {
  read: normalizeCharacter,
  apply: applyVitalsDiff,
  cap: capHeals,
};

export const BLOCK_READER: SheetReader<BlockSheet, null> = {
  read: normalizeBlockSheet,
  apply: applyBarsDiff,
  cap: capBars,
};

export const FREE_READER: BlockReader<FreeSheet> = {
  read: normalizeFreeSheet,
  apply: applyBarsDiff,
  cap: capBars,
  versionOf: freeVersion,
};

export const SURVIVAL_READER: BlockReader<SurvivalSheet> = {
  versionOf: survivalVersion,
  read: normalizeSurvivalSheet,
  apply: applyBarsDiff,
  cap: capBars,
};

export const FANTASY_READER: BlockReader<FantasySheet> = {
  versionOf: fantasyVersion,
  read: normalizeFantasySheet,
  apply: applyBarsDiff,
  cap: capBars,
};

export function withSheetVitals(record: CharacterRecord, data: SheetVitals): CharacterRecord {
  return {
    ...record,
    data: {
      ...(record.data as Record<string, unknown>),
      vitals: data.vitals,
      tempVitals: data.tempVitals,
      conditions: data.conditions,
    },
  };
}

export function createSheetPatch<T extends SheetVitals, M>(
  client: QueryClient,
  characterId: string,
  reader: SheetReader<T, M>,
) {
  const key = characterKeys.one(characterId);
  const inFlight: VitalsDiff[] = [];
  let unsent: VitalsDiff = {};
  let queue: Promise<void> = Promise.resolve();
  let written: CharacterRecord | undefined;

  const cached = () => client.getQueryData<CharacterRecord>(key);

  function write(record: CharacterRecord) {
    client.setQueryData(key, record);
    written = cached();
  }

  function show(record: CharacterRecord, diffs: VitalsDiff[]) {
    const sheet = reader.read(record.data);
    write(
      sheet.readOnly ? record : withSheetVitals(record, diffs.reduce(reader.apply, sheet.data)),
    );
  }

  function settle(next: CharacterRecord, known: CharacterRecord | undefined, diffs: VitalsDiff[]) {
    if (known && known.vitalsRevision > next.vitalsRevision) {
      write({
        ...withSheetVitals(next, reader.read(known.data).data),
        vitalsRevision: known.vitalsRevision,
      });
      return;
    }
    show(next, diffs);
  }

  function receive(next: CharacterRecord) {
    settle(next, cached(), [...inFlight, unsent]);
  }

  function rebaseOnRefetch() {
    const current = cached();
    if (current && current !== written) {
      settle(current, written, [unsent]);
    }
  }

  function fail() {
    toast("Não deu para salvar PV e condições. A ficha voltou ao que está salvo.");
    void client.invalidateQueries({ queryKey: key, refetchType: "all" });
  }

  function send(): Promise<void> {
    if (isEmptyVitalsDiff(unsent)) {
      return queue;
    }
    const batch = unsent;
    unsent = {};
    inFlight.push(batch);
    queue = queue
      .then(() => patchVitals(characterId, batch))
      .then(
        (next) => {
          inFlight.shift();
          receive(next);
        },
        () => {
          inFlight.shift();
          fail();
        },
      )
      .catch(() => undefined);
    return queue;
  }

  function current(): T | undefined {
    rebaseOnRefetch();
    const record = cached();
    return record && reader.read(record.data).data;
  }

  function apply(diff: VitalsDiff, max: M | null) {
    const data = current();
    const capped = data ? reader.cap(data, diff, max) : diff;
    if (isEmptyVitalsDiff(capped)) {
      return;
    }
    if (needsOwnRequest(unsent, capped)) {
      void send();
    }
    unsent = mergeVitalsDiff(unsent, capped);
    const record = cached();
    if (record) {
      show(record, [capped]);
    }
  }

  return { apply, send, receive, current };
}

export function createVitalsPatch(client: QueryClient, characterId: string) {
  return createSheetPatch(client, characterId, ORDEM_READER);
}

export function useBatchedSend(send: () => unknown) {
  const [pushed, setPushed] = useState(0);
  const [sent, setSent] = useState(0);
  const save = useCallback(
    (count: number) => {
      setSent(count);
      void send();
    },
    [send],
  );
  useDebouncedSave(pushed, sent, save, VITALS_DELAY_MS);
  return useCallback(() => setPushed((count) => count + 1), []);
}

export function useSheetPatch<T extends SheetVitals, M>(
  characterId: string,
  reader: SheetReader<T, M>,
) {
  const client = useQueryClient();
  const patch = useMemo(
    () => createSheetPatch(client, characterId, reader),
    [client, characterId, reader],
  );
  const queue = useBatchedSend(patch.send);

  return useMemo(
    () => ({
      push: (diff: VitalsDiff, max: M | null = null) => {
        patch.apply(diff, max);
        queue();
      },
      receive: patch.receive,
    }),
    [patch, queue],
  );
}
