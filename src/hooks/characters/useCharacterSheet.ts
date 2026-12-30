import { readArchiveVariants } from "@/utils/tabletop/model/tokenVariants";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type SetStateAction } from "react";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { ApiError } from "@/api/http";
import { useDebouncedSave } from "@/hooks/useDebouncedSave";
import type { CharacterData, CharacterRecord, SaveState } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { saveCharacterData, updateCharacter } from "@/api/characters";
import { useCampaignResource } from "@/hooks/campaigns/queries";
import { characterKeys, useCharacter, useOrdemCatalog } from "@/hooks/characters/queries";
import { useVitalsPatch } from "@/hooks/characters/useVitalsPatch";
import { withCampaignResource } from "@/utils/campaigns/resource";
import { maxVitals } from "@/utils/characters/sheet";
import {
  isEmptyVitalsDiff,
  vitalsChange,
  withVitalsFrom,
  type VitalsDiff,
} from "@/utils/characters/vitalsDiff";

const SHEET_REFETCH_MS = 4000;

function saveFailureState(error: Error): SaveState {
  if (error instanceof ApiError && error.status === 409) {
    return "conflict";
  }
  if (error instanceof ApiError && error.status === 404) {
    return "readonly";
  }
  return "failed";
}

export function useCharacterSheet(record: CharacterRecord, catalog: OrdemCatalog) {
  const client = useQueryClient();
  const live = useMemo(() => normalizeCharacter(record.data), [record.data]);
  const [local, setLocal] = useState(live.data);
  const [saved, setSaved] = useState(live.data);
  const [state, setState] = useState<SaveState>(live.readOnly ? "readonly" : "saved");
  const [header, setHeader] = useState({ name: record.name, player: record.playerName ?? "" });
  const [savedHeader, setSavedHeader] = useState(header);
  const revision = useRef(record.revision);
  const locked = state === "readonly" || state === "conflict";
  const vitals = useVitalsPatch(record.id);
  const { resource } = useCampaignResource(record.campaignId);
  const stored = useMemo(() => withVitalsFrom(local, live.data), [local, live.data]);
  const data = useMemo(() => withCampaignResource(stored, resource), [stored, resource]);
  const max = maxVitals(data, catalog);

  const saveData = useMutation({
    scope: { id: `character:${record.id}` },
    mutationFn: (value: CharacterData) => saveCharacterData(record.id, revision.current, value),
    onSuccess: (next) => {
      revision.current = next.revision;
      vitals.receive(next);
      if (
        JSON.stringify(readArchiveVariants(normalizeCharacter(next.data).data)) !==
        JSON.stringify(readArchiveVariants(live.data))
      ) {
        void client.invalidateQueries({ queryKey: characterKeys.list, exact: true });
        void client.invalidateQueries({
          queryKey: characterKeys.campaign(record.campaignId),
          exact: true,
        });
      }
      setState("saved");
    },
    onError: (error) => setState(saveFailureState(error)),
  });

  const idle = (state === "saved" || state === "readonly") && local === saved;
  useEffect(() => {
    if (!idle || saveData.isPending || record.revision <= revision.current) {
      return;
    }
    revision.current = record.revision;
    setLocal(live.data);
    setSaved(live.data);
  }, [idle, saveData.isPending, record.revision, live.data]);

  useDebouncedSave(local, saved, (value: CharacterData) => {
    setSaved(value);
    if (locked) {
      return;
    }
    setState("saving");
    saveData.mutate(value);
  });

  const saveHeader = useMutation({
    scope: { id: `character-header:${record.id}` },
    mutationFn: (value: typeof header) =>
      updateCharacter(record.id, {
        name: value.name.trim(),
        playerName: value.player.trim() || null,
      }),
    onSuccess: () => {
      setState((current) => (current === "failed" ? "saved" : current));
      void client.invalidateQueries({ queryKey: characterKeys.list });
    },
    onError: () => setState("failed"),
  });

  useDebouncedSave(header, savedHeader, (value) => {
    setSavedHeader(value);
    if (!locked && value.name.trim()) {
      saveHeader.mutate(value);
    }
  });

  const changeVitals = (diff: VitalsDiff) => {
    if (!locked) {
      vitals.push(diff, max);
    }
  };

  const setData = (action: SetStateAction<CharacterData>) => {
    if (typeof action === "function") {
      setLocal(action);
      return;
    }
    const change = vitalsChange(data, action);
    if (!locked && !isEmptyVitalsDiff(change)) {
      vitals.push(change, maxVitals(action, catalog));
    }
    setLocal(resource ? { ...action, resource: local.resource } : action);
  };

  return {
    record,
    catalog,
    data,
    stored,
    resource,
    setData,
    changeVitals,
    header,
    setHeader,
    state,
    locked,
    max,
    unsaved:
      state === "saving" ||
      state === "failed" ||
      local !== saved ||
      header !== savedHeader ||
      saveHeader.isPending,
  };
}

export type CharacterSheetSession = ReturnType<typeof useCharacterSheet>;

export function useSheetSource(characterId: string) {
  const character = useCharacter(characterId, { refetchInterval: SHEET_REFETCH_MS });
  const { catalog, isPending: catalogPending } = useOrdemCatalog(
    character.data?.campaignId ?? null,
    character.data !== undefined,
  );
  const campaign = useCampaignResource(character.data?.campaignId ?? null);
  const [generation, setGeneration] = useState(0);
  return {
    character,
    catalog,
    rulesPending: catalogPending || campaign.isLoading,
    key: `${characterId}-${generation}`,
    reload: () => void character.refetch().then(() => setGeneration((value) => value + 1)),
  };
}
