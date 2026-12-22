import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { createCharacter } from "@/api/characters";
import { describeError } from "@/api/describeError";
import { ApiError } from "@/api/http";
import { importFromCris, pictureFromCris } from "@/api/imports";
import { uploadImage } from "@/hooks/archive/queries";
import { refreshCharacters, useOrdemCatalog } from "@/hooks/characters/queries";
import type { CharacterRecord } from "@/types/character";
import { crisToCharacter, type CrisImport, type CrisSheet } from "@/utils/characters/crisImport";
import { crisSheetKey } from "@/utils/characters/crisLinks";
import { TOKEN_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";

const BUSY_WAIT_MS = 4_000;
const BUSY_ATTEMPTS = 6;
const FORMAT_CHANGED = "O formato da ficha do C.R.I.S. mudou e a importação ainda não acompanha.";
const LOOKUP_ERRORS: Record<string, string> = {
  invalid_link: "Cole o link da ficha do C.R.I.S. (crisordemparanormal.com/agente/…).",
  not_found: "Essa ficha não existe no C.R.I.S.",
  private_sheet:
    "Essa ficha é privada. O dono precisa desligar 'Ficha privada' nas configurações dela no C.R.I.S.",
  source_unavailable: "O C.R.I.S. não respondeu. Tente de novo em instantes.",
};

interface FoundSheet {
  link: string;
  status: "found";
  original: object;
  sheet: CrisSheet;
  photo: File | null;
  photoUrl: string | null;
  photoLost: boolean;
}

export interface CrisFailure {
  link: string;
  status: "failed";
  reason: string;
}

interface PendingLink {
  link: string;
  status: "waiting" | "searching";
}

type CrisEntry = FoundSheet | CrisFailure | PendingLink;

export interface CrisAgent extends FoundSheet {
  result: CrisImport;
}

export interface SavedAgent {
  record: CharacterRecord;
  photoLost: boolean;
}

const lookupError = (error: unknown) =>
  error instanceof ApiError ? describeError(error, LOOKUP_ERRORS) : FORMAT_CHANGED;

const isFound = (entry: CrisEntry) => entry.status === "found";
const isFailed = (entry: CrisEntry) => entry.status === "failed";
const isPending = (entry: CrisEntry) => !isFound(entry) && !isFailed(entry);

function forgetPhoto(entry: CrisEntry) {
  if (entry.status === "found" && entry.photoUrl) {
    URL.revokeObjectURL(entry.photoUrl);
  }
}

async function whenFree<T>(request: () => Promise<T>, attempts = BUSY_ATTEMPTS): Promise<T> {
  try {
    return await request();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 429 || attempts <= 1) {
      throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, BUSY_WAIT_MS));
    return whenFree(request, attempts - 1);
  }
}

async function findSheet(link: string): Promise<FoundSheet | CrisFailure> {
  try {
    const { original, sheet } = await whenFree(() => importFromCris(link));
    const hasPhoto = sheet.sheetPictureURL !== "";
    const photo = hasPhoto ? await whenFree(() => pictureFromCris(link)).catch(() => null) : null;
    return {
      link,
      status: "found",
      original,
      sheet,
      photo,
      photoUrl: photo && URL.createObjectURL(photo),
      photoLost: hasPhoto && !photo,
    };
  } catch (error) {
    return { link, status: "failed", reason: lookupError(error) };
  }
}

async function savePhoto(photo: File) {
  const { assetId } = await whenFree(() => uploadImage(photo, TOKEN_IMAGE_SIZE));
  return assetId;
}

async function saveAgent(agent: CrisAgent, campaignId: string | null): Promise<SavedAgent> {
  const { result, original, photo } = agent;
  const imageAssetId = photo ? await savePhoto(photo).catch(() => null) : null;
  const record = await whenFree(() =>
    createCharacter({
      name: result.name,
      campaignId,
      playerName: result.playerName,
      system: "ordem-paranormal",
      imageAssetId,
      data: result.data,
      importedSheet: original,
    }),
  );
  return { record, photoLost: agent.photoLost || (photo !== null && !imageAssetId) };
}

export function useCrisImport(
  campaignId: string | null,
  open: boolean,
  onCreated: (saved: SavedAgent[]) => void,
) {
  const client = useQueryClient();
  const {
    data: catalog,
    isError: catalogFailed,
    isFetching: catalogLoading,
    refetch,
  } = useOrdemCatalog(campaignId, open);
  const [entries, setEntries] = useState<CrisEntry[]>([]);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [saved, setSaved] = useState<ReadonlyMap<string, SavedAgent>>(new Map());
  const session = useRef(new AbortController());

  const agents = useMemo<CrisAgent[]>(
    () =>
      catalog
        ? entries
            .filter(isFound)
            .map((entry) => ({ ...entry, result: crisToCharacter(entry.sheet, catalog) }))
        : [],
    [entries, catalog],
  );
  const missing = agents.filter(({ link }) => !saved.has(link));
  const awaitsCatalog = entries.some(isFound) && !catalog;

  const create = useMutation({
    mutationFn: async () => {
      const done = new Map(saved);
      const failures: CrisFailure[] = [];
      for (const agent of missing) {
        try {
          done.set(agent.link, await saveAgent(agent, campaignId));
          setSaved(new Map(done));
        } catch (error) {
          failures.push({ link: agent.link, status: "failed", reason: describeError(error) });
        }
      }
      return { done: [...done.values()], failures };
    },
    onSuccess: ({ done, failures }) => {
      refreshCharacters(client);
      if (failures.length === 0) {
        onCreated(done);
      }
    },
  });

  function settle(settled: CrisEntry) {
    setEntries((current) =>
      current.map((entry) => (entry.link === settled.link ? settled : entry)),
    );
  }

  async function lookUp(link: string) {
    const { signal } = session.current;
    const answer = await findSheet(link);
    if (signal.aborted) {
      forgetPhoto(answer);
      return false;
    }
    settle(answer);
    return true;
  }

  async function search(links: string[]) {
    if (!catalog) {
      void refetch();
    }
    create.reset();
    const kept = entries.filter(isFound);
    const known = new Set(kept.map(({ link }) => crisSheetKey(link)));
    const added = links.filter((link) => !known.has(crisSheetKey(link)));
    setEntries([...kept, ...added.map((link) => ({ link, status: "waiting" as const }))]);
    for (const link of added) {
      settle({ link, status: "searching" });
      if (!(await lookUp(link))) {
        return;
      }
    }
  }

  async function retry(link: string) {
    setRetrying(link);
    if (await lookUp(link)) {
      setRetrying(null);
    }
  }

  function interrupt() {
    session.current.abort();
    session.current = new AbortController();
    setRetrying(null);
  }

  return {
    catalog,
    entries,
    agents,
    missing,
    saved,
    retrying,
    failures: entries.filter(isFailed),
    createFailures: create.data?.failures ?? [],
    catalogFailed: awaitsCatalog && catalogFailed && !catalogLoading,
    isSearching: entries.some(isPending) || (awaitsCatalog && (catalogLoading || !catalogFailed)),
    isCreating: create.isPending,
    create: () => create.mutate(),
    search: (links: string[]) => void search(links),
    retry: (link: string) => void retry(link),
    remove: (link: string) =>
      setEntries((current) => current.filter((entry) => entry.link !== link)),
    stop() {
      interrupt();
      setEntries((current) => current.filter((entry) => !isPending(entry)));
    },
    reset() {
      interrupt();
      entries.forEach(forgetPhoto);
      setEntries([]);
      setSaved(new Map());
      create.reset();
    },
  };
}
