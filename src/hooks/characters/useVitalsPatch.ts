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
  type VitalsDiff,
} from "@/utils/characters/vitalsDiff";
import type { CharacterData, CharacterRecord, CharacterVitals } from "@/types/character";

const VITALS_DELAY_MS = 300;

export function withSheetVitals(record: CharacterRecord, data: CharacterData): CharacterRecord {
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

export function createVitalsPatch(client: QueryClient, characterId: string) {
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
    const sheet = normalizeCharacter(record.data);
    write(
      sheet.readOnly ? record : withSheetVitals(record, diffs.reduce(applyVitalsDiff, sheet.data)),
    );
  }

  function settle(next: CharacterRecord, known: CharacterRecord | undefined, diffs: VitalsDiff[]) {
    if (known && known.vitalsRevision > next.vitalsRevision) {
      write({
        ...withSheetVitals(next, normalizeCharacter(known.data).data),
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

  function current(): CharacterData | undefined {
    rebaseOnRefetch();
    const record = cached();
    return record && normalizeCharacter(record.data).data;
  }

  function apply(diff: VitalsDiff, max: CharacterVitals | null) {
    const data = current();
    const capped = data ? capHeals(data, diff, max) : diff;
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

export function useVitalsPatch(characterId: string) {
  const client = useQueryClient();
  const patch = useMemo(() => createVitalsPatch(client, characterId), [client, characterId]);
  const queue = useBatchedSend(patch.send);

  return useMemo(
    () => ({
      push: (diff: VitalsDiff, max: CharacterVitals | null = null) => {
        patch.apply(diff, max);
        queue();
      },
      receive: patch.receive,
    }),
    [patch, queue],
  );
}
