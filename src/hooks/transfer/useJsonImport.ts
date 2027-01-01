import { DEFAULT_SYSTEM } from "@/utils/systems/systems";
import { brewsOf } from "@/utils/campaigns/homebrew/brews";
import { useCampaignSystem } from "@/hooks/campaigns/queries";
import { withFittingSystem } from "@/utils/transfer/systems";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { describeError } from "@/api/describeError";
import { characterKeys, refreshCharacters, useOrdemCatalog } from "@/hooks/characters/queries";
import type { OrdemCatalog } from "@/types/ordem";
import type { RawItem, Reading, TransferFile, TransferKind } from "@/types/transfer";
import { sameText } from "@/utils/search";
import { isImageFile } from "@/utils/tabletop/editor/imageFiles";
import { readAnyAgent } from "@/utils/transfer/agents";
import { readCreature, readObject } from "@/utils/transfer/bestiary";
import { imageIdOf, recordOf, textOf } from "@/utils/transfer/fields";
import { MAX_TRANSFER_BYTES, parseTransfer, TransferFileError } from "@/utils/transfer/file";
import { brewKindOfItem, brewOrder, readBrew } from "@/utils/transfer/brewJson";
import { catalogRefs } from "@/utils/transfer/homebrew";
import { findImage } from "@/utils/transfer/images";
import { overLimit, reviewRows, startingChoice, type ReviewRow } from "@/utils/transfer/review";
import { ImportItemError, saveItem, type ImportSession, type ImportTarget } from "./saveItem";

export interface TakenName {
  name: string;
  kind?: string;
}

interface Outcome {
  index: number;
  name: string;
  reason: string;
}

interface Source extends TransferFile {
  pictures: readonly File[];
}

type Step = "choose" | "review" | "saving" | "failed";

const EMPTY_SOURCE: Source = { kind: "agentes", items: [], images: new Map(), pictures: [] };
const NOTHING_CHOSEN: ReadonlySet<number> = new Set();
const IN_FILE = "arquivo";

const reasonOf = (error: unknown) =>
  error instanceof ImportItemError ? error.message : describeError(error);

const lostText = (count: number) =>
  count === 1 ? "Entrou sem uma imagem" : `Entrou sem ${count} imagens`;

async function jsonText(text: string, files: readonly File[]): Promise<string> {
  const documents = files.filter((file) => !isImageFile(file));
  if (documents.length > 1) throw new TransferFileError("Escolha um JSON por vez.");
  const [document] = documents;
  if (document && document.size > MAX_TRANSFER_BYTES) {
    throw new TransferFileError("O arquivo passa de 200 MB.");
  }
  const found = document ? await document.text() : text;
  if (!found.trim()) throw new TransferFileError("Escolha o arquivo JSON ou cole o texto dele.");
  return found;
}

const hasNamed = (system: string, items: readonly RawItem[], kind: string, name: string) =>
  items.some((item) => brewKindOfItem(system, item) === kind && sameText(textOf(item.nome), name));

const isTaken = (system: string, item: RawItem, taken: readonly TakenName[]) =>
  taken.some(
    ({ name, kind }) =>
      sameText(name, textOf(item.nome)) && (!kind || kind === brewKindOfItem(system, item)),
  );

function readItems(
  kind: TransferKind,
  system: string,
  items: readonly RawItem[],
  catalog: OrdemCatalog,
  chosen: ReadonlySet<number>,
  campaignSystem: string | null,
): Reading<unknown>[] {
  if (kind === "agentes")
    return items.map((item) => withFittingSystem(readAnyAgent(item, catalog), campaignSystem));
  if (kind === "criaturas")
    return items.map((item) => withFittingSystem(readCreature(item), campaignSystem));
  if (kind === "objetos") return items.map(readObject);
  const book = catalogRefs(catalog);
  const entering = items.filter((_, index) => chosen.has(index));
  const refs = {
    classId: (name: string) =>
      hasNamed(system, entering, "class", name) ? IN_FILE : book.classId(name),
    powerId: (name: string) =>
      hasNamed(system, entering, "power", name) ? IN_FILE : book.powerId(name),
  };
  return items.map((item) => readBrew(system, item, refs));
}

const pictureOf = (item: RawItem, replaced: File | undefined, { pictures }: Source) =>
  replaced ?? (textOf(item.imagem) ? findImage(textOf(item.imagem), pictures) : null);

function imageState(item: RawItem, replaced: File | undefined, source: Source): ReviewRow["image"] {
  if (pictureOf(item, replaced, source)) return "ready";
  const carried = imageIdOf(item) ?? imageIdOf(recordOf(item.dados));
  if (carried) return source.images.has(carried) ? "ready" : "missing";
  return textOf(item.imagem) ? "missing" : "none";
}

export function useJsonImport(
  target: ImportTarget,
  taken: readonly TakenName[],
  open: boolean,
  onDone: (count: number) => void,
) {
  const { kind, campaignId } = target;
  const client = useQueryClient();
  const system = useCampaignSystem(campaignId);
  const campaignSystem = campaignId ? system : null;
  const homebrewSystem = target.kind === "homebrew" ? target.system : DEFAULT_SYSTEM;
  const usesCatalog =
    kind === "agentes" || (kind === "homebrew" && Boolean(brewsOf(homebrewSystem)?.inCatalog));
  const { catalog, data, isError, refetch } = useOrdemCatalog(campaignId, open && usesCatalog);
  const [step, setStep] = useState<Step>("choose");
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState(EMPTY_SOURCE);
  const [replaced, setReplaced] = useState<ReadonlyMap<number, File>>(new Map());
  const [chosen, setChosen] = useState(NOTHING_CHOSEN);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [failures, setFailures] = useState<Outcome[]>([]);
  const [incomplete, setIncomplete] = useState<Outcome[]>([]);
  const stopping = useRef(false);
  const saved = useRef(new Set<number>());
  const session = useRef<Pick<ImportSession, "uploads" | "created">>({
    uploads: new Map(),
    created: [],
  });

  const readings = useMemo(
    () => readItems(kind, homebrewSystem, source.items, catalog, chosen, campaignSystem),
    [kind, homebrewSystem, source, catalog, chosen, campaignSystem],
  );

  const rowsOf = (from: Source, read: readonly Reading<unknown>[]) =>
    reviewRows(
      read,
      (index) => isTaken(homebrewSystem, from.items[index] ?? {}, taken),
      (index) => imageState(from.items[index] ?? {}, replaced.get(index), from),
    );

  async function read(text: string, files: readonly File[]) {
    setError(null);
    try {
      const file = parseTransfer(await jsonText(text, files), kind);
      const next = { ...file, pictures: files.filter(isImageFile) };
      setSource(next);
      setReplaced(new Map());
      setChosen(
        startingChoice(
          rowsOf(
            next,
            readItems(kind, homebrewSystem, next.items, catalog, NOTHING_CHOSEN, campaignSystem),
          ),
        ),
      );
      setStep("review");
    } catch (failure) {
      setError(
        failure instanceof TransferFileError ? failure.message : "Não deu para ler o arquivo.",
      );
    }
  }

  function refresh() {
    if (kind === "agentes") {
      refreshCharacters(client);
      return;
    }
    const queryKey = kind === "homebrew" ? characterKeys.catalog(campaignId) : ["archive"];
    void client.invalidateQueries({ queryKey });
  }

  const isWaiting = (index: number) => chosen.has(index) && !saved.current.has(index);

  async function start() {
    const { items, images } = source;
    const ordered = kind === "homebrew" ? brewOrder(homebrewSystem, items) : items;
    const failed: Outcome[] = [];
    const lost = [...incomplete];
    stopping.current = false;
    setFailures([]);
    setStep("saving");
    for (const item of ordered) {
      const index = items.indexOf(item);
      if (stopping.current) break;
      if (!isWaiting(index)) continue;
      const name = textOf(item.nome);
      setProgress({ done: saved.current.size + failed.length, total: chosen.size });
      try {
        const lostImages = await saveItem(item, pictureOf(item, replaced.get(index), source), {
          ...session.current,
          target,
          catalog,
          images,
          awaited: (wanted, required) =>
            hasNamed(
              homebrewSystem,
              items.filter((_, other) => isWaiting(other)),
              wanted,
              required,
            ),
        });
        saved.current.add(index);
        if (lostImages > 0) lost.push({ index, name, reason: lostText(lostImages) });
      } catch (failure) {
        failed.push({ index, name, reason: reasonOf(failure) });
      }
    }
    refresh();
    setFailures(failed);
    setIncomplete(lost);
    setProgress({ done: saved.current.size, total: chosen.size });
    if (saved.current.size === chosen.size && lost.length === 0) onDone(chosen.size);
    else setStep("failed");
  }

  return {
    step,
    error,
    rows: rowsOf(source, readings),
    chosen,
    progress,
    failures,
    incomplete,
    catalog,
    system: target.kind === "homebrew" ? target.system : campaignSystem,
    isReady: !usesCatalog || data !== undefined,
    catalogFailed: usesCatalog && isError && data === undefined,
    limit: overLimit(kind, taken.length, chosen.size),
    reloadCatalog: () => void refetch(),
    read: (text: string, files: readonly File[]) => void read(text, files),
    toggle(index: number) {
      const next = new Set(chosen);
      if (!next.delete(index)) next.add(index);
      setChosen(next);
    },
    setImage: (index: number, file: File) =>
      setReplaced((current) => new Map(current).set(index, file)),
    start: () => void start(),
    stop() {
      stopping.current = true;
    },
    back: () => setStep("choose"),
  };
}
