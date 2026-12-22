import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { createCharacter } from "@/api/characters";
import { describeError } from "@/api/describeError";
import { ApiError } from "@/api/http";
import { importFromCris, pictureFromCris } from "@/api/imports";
import { uploadImage } from "@/hooks/archive/queries";
import { refreshCharacters, useOrdemCatalog } from "@/hooks/characters/queries";
import type { CharacterRecord } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { crisToCharacter, type CrisImport, type CrisSheet } from "@/utils/characters/crisImport";
import { crisSheetKey } from "@/utils/characters/crisLinks";
import { TOKEN_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";

const BUSY_WAIT_MS = 4_000;
const BUSY_ATTEMPTS = 15;
const PICTURES_AT_ONCE = 3;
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
  picturesLost: number;
}

interface Progress {
  done: number;
  total: number;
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

const readPicture = (link: string, address: string) =>
  whenFree(() => pictureFromCris(link, address));

async function findSheet(link: string): Promise<FoundSheet | CrisFailure> {
  try {
    const { original, sheet } = await whenFree(() => importFromCris(link));
    const address = sheet.sheetPictureURL;
    const hasPhoto = address !== "";
    const photo = hasPhoto ? await readPicture(link, address).catch(() => null) : null;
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

async function savePicture(picture: File) {
  const { assetId } = await whenFree(() => uploadImage(picture, TOKEN_IMAGE_SIZE));
  return assetId;
}

async function copyPictures(link: string, addresses: string[], onSettled: () => void) {
  const copied = new Map<string, string>();
  const waiting = [...addresses];
  const copyNext = async (): Promise<void> => {
    const address = waiting.shift();
    if (address === undefined) {
      return;
    }
    const assetId = await readPicture(link, address)
      .then(savePicture)
      .catch(() => null);
    if (assetId) {
      copied.set(address, assetId);
    }
    onSettled();
    return copyNext();
  };
  await Promise.all(Array.from({ length: PICTURES_AT_ONCE }, copyNext));
  return copied;
}

async function saveAgent(
  agent: CrisAgent,
  catalog: OrdemCatalog,
  campaignId: string | null,
  onPicture: () => void,
): Promise<SavedAgent> {
  const { link, sheet, original, photo } = agent;
  const imageAssetId = photo ? await savePicture(photo).catch(() => null) : null;
  const copied = await copyPictures(link, agent.result.pictures, onPicture);
  const picturesLost = agent.result.pictures.length - copied.size;
  if (imageAssetId) {
    copied.set(sheet.sheetPictureURL, imageAssetId);
  }
  const result = crisToCharacter(sheet, catalog, copied);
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
  return {
    record,
    photoLost: agent.photoLost || (photo !== null && !imageAssetId),
    picturesLost,
  };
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
  const [pictures, setPictures] = useState<Progress>({ done: 0, total: 0 });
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
    mutationFn: async (book: OrdemCatalog) => {
      const done = new Map(saved);
      const failures: CrisFailure[] = [];
      const countPicture = () => setPictures((current) => ({ ...current, done: current.done + 1 }));
      setPictures({
        done: 0,
        total: missing.reduce((total, { result }) => total + result.pictures.length, 0),
      });
      for (const agent of missing) {
        try {
          done.set(agent.link, await saveAgent(agent, book, campaignId, countPicture));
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
    pictures,
    create() {
      if (catalog) {
        create.mutate(catalog);
      }
    },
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
