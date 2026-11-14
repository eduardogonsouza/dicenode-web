import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { normalizeCharacter } from "@/features/character/normalize";
import { ApiError } from "@/lib/api/http";
import { useDebouncedSave } from "@/lib/useDebouncedSave";
import type { CharacterData } from "@/types/character";
import type { CharacterRecord, SaveState } from "@/types/characters";
import type { OrdemCatalog } from "@/types/ordem";
import { saveCharacterData, updateCharacter } from "./api";
import { characterKeys, useCharacter, useOrdemCatalog } from "./queries";
import { maxVitals } from "./sheet";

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
  const normalized = normalizeCharacter(record.data);
  const [data, setData] = useState(normalized.data);
  const [saved, setSaved] = useState(normalized.data);
  const [state, setState] = useState<SaveState>(normalized.readOnly ? "readonly" : "saved");
  const [header, setHeader] = useState({ name: record.name, player: record.playerName ?? "" });
  const [savedHeader, setSavedHeader] = useState(header);
  const revision = useRef(record.revision);
  const locked = state === "readonly" || state === "conflict";

  const saveData = useMutation({
    scope: { id: `character:${record.id}` },
    mutationFn: (value: CharacterData) => saveCharacterData(record.id, revision.current, value),
    onSuccess: (next) => {
      revision.current = next.revision;
      client.setQueryData(characterKeys.one(record.id), next);
      setState("saved");
    },
    onError: (error) => setState(saveFailureState(error)),
  });

  useDebouncedSave(data, saved, (value: CharacterData) => {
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

  return {
    record,
    catalog,
    data,
    setData,
    header,
    setHeader,
    state,
    locked,
    max: maxVitals(data, catalog),
  };
}

export type CharacterSheetSession = ReturnType<typeof useCharacterSheet>;

export function useSheetSource(characterId: string) {
  const character = useCharacter(characterId);
  const { catalog, isPending: catalogPending } = useOrdemCatalog(
    character.data?.campaignId ?? null,
    character.isSuccess,
  );
  const [generation, setGeneration] = useState(0);
  return {
    character,
    catalog,
    catalogPending,
    key: `${characterId}-${generation}`,
    reload: () => void character.refetch().then(() => setGeneration((value) => value + 1)),
  };
}
