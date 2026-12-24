import { IconFolder, IconPencil, IconTrash, IconUpload } from "@tabler/icons-react";
import { ImportReview } from "@/components/ImportReview";
import type { ImageDraft } from "@/utils/tabletop/model/library";
import { Button } from "@/components/Button";
import { Dialog, DialogActions } from "@/components/Dialog";
import { TextField } from "@/components/TextField";
import { useDeferredValue, useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/browser";
import { Card } from "@/components/Card";
import { SearchField } from "@/components/SearchField";
import {
  IMAGE_ACCEPT,
  isImageFile,
  OBJECT_IMAGE_SIZE,
  readImageFiles,
  TOKEN_IMAGE_SIZE,
} from "@/utils/tabletop/editor/imageFiles";
import {
  addLibraryItems,
  libraryEntries,
  libraryRoom,
  objectItemFrom,
  removeLibraryItem,
  renameLibraryItem,
  tokenItemFrom,
} from "@/utils/tabletop/model/library";
import { LIBRARY_MIME } from "@/components/Board";
import { firstLetter, plural } from "@/utils/format";
import { searchBy } from "@/utils/search";
import type { AccountLibraryEntry, LibraryDrop } from "@/types/editor";
import type { EntityKind, TabletopDocument } from "@/types/tabletop";
import { Choice, NumberInput } from "@/components/PaperControls";
import { MAX_LIBRARY_ITEMS, MAX_PLACE_COUNT } from "@/utils/tabletop/model/limits";
import { clamp, MAX_TEXT } from "@/utils/schema";
import { VirtualTiles } from "./VirtualTiles";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import { TextButton } from "@/components/TextButton";
import { PanelNote, PanelError } from "@/components/PanelText";

interface LibraryPanelProps {
  document: TabletopDocument;
  edit: EditDocument;
  account?: AccountLibraryEntry[];
  onPlace: (drop: LibraryDrop, count: number) => void;
}

const COLUMNS = 3;
const ROW_HEIGHT = 118;

const KINDS = [
  { value: "token", label: "Tokens" },
  { value: "object", label: "Objetos" },
] as const;

interface RenamingItem {
  kind: EntityKind;
  id: string;
  name: string;
}

function RenameItem({
  item,
  onRename,
  onClose,
}: {
  item: RenamingItem;
  onRename: (name: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(item.name);
  const typed = name.trim();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={`Renomear ${item.name}`}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!typed) {
            return;
          }
          if (typed !== item.name) {
            onRename(typed);
          }
          onClose();
        }}
      >
        <TextField
          label="Nome"
          name="name"
          value={name}
          maxLength={MAX_TEXT}
          onValueChange={setName}
        />
        <DialogActions>
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" tone="primary" disabled={!typed}>
            Salvar nome
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function leftOutNotice(count: number, kind: EntityKind) {
  const limit = MAX_LIBRARY_ITEMS.toLocaleString("pt-BR");
  const items = kind === "token" ? "tokens" : "objetos";
  return `${plural(count, "imagem ficou", "imagens ficaram")} de fora: a biblioteca aceita até ${limit} ${items}. Tire alguns e importe o resto.`;
}

export function LibraryPanel({ document, edit, account = [], onPlace }: LibraryPanelProps) {
  const touch = useMediaQuery("(pointer: coarse)");
  const [kind, setKind] = useState<EntityKind>("token");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(1);
  const [renaming, setRenaming] = useState<RenamingItem | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const [review, setReview] = useState<File[] | null>(null);
  const search = useDeferredValue(query);
  const entries = searchBy(libraryEntries(document, kind, account), search, ["name"]);

  const importImages = async (images: { file: File; name?: string }[]) => {
    if (images.length === 0) {
      return;
    }
    setBusy(true);
    const accepted = images.slice(0, libraryRoom(document, kind));
    const leftOut = images.length - accepted.length;
    const drafts: ImageDraft[] = [];
    const failures: string[] = [];
    for (const { file, name } of accepted) {
      const read = await readImageFiles(
        [file],
        kind === "token" ? TOKEN_IMAGE_SIZE : OBJECT_IMAGE_SIZE,
      );
      drafts.push(...read.drafts.map((draft) => (name ? { ...draft, name } : draft)));
      failures.push(...read.errors);
    }
    setBusy(false);
    setErrors(leftOut > 0 ? [leftOutNotice(leftOut, kind), ...failures] : failures);
    if (drafts.length > 0) {
      const made = kind === "token" ? drafts.map(tokenItemFrom) : [];
      edit((current) =>
        kind === "token"
          ? addLibraryItems(
              current,
              made.map((draft) => draft.item),
              [],
              Object.assign({}, ...made.map((draft) => draft.images)),
            )
          : addLibraryItems(current, [], drafts.map(objectItemFrom)),
      );
    }
  };

  const chooseImages = (files: File[]) => {
    if (busy) {
      return;
    }
    const images = files.filter(isImageFile);
    if (images.length > 1) {
      setReview(images);
      return;
    }
    const [only = files[0]] = images;
    void importImages(only ? [{ file: only }] : []);
  };

  return (
    <Card label="Biblioteca" meta={plural(entries.length, "item", "itens")}>
      <div
        className="grid gap-1"
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes("Files")) {
            event.preventDefault();
          }
        }}
        onDrop={(event) => {
          if (event.dataTransfer.types.includes("Files")) {
            event.preventDefault();
            chooseImages([...event.dataTransfer.files]);
          }
        }}
      >
        <Choice
          label="Tokens ou objetos"
          value={kind}
          options={KINDS}
          onChange={(next) => {
            setKind(next);
            setErrors([]);
          }}
        />
        <SearchField label="Procurar na biblioteca" value={query} onChange={setQuery} />
        {kind === "token" && (
          <NumberInput
            label="Quantos tokens pôr a cada clique"
            value={count}
            min={1}
            max={MAX_PLACE_COUNT}
            onCommit={(value) => setCount(clamp(Math.round(value), 1, MAX_PLACE_COUNT))}
          />
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
          <TextButton onClick={() => fileRef.current?.click()} disabled={busy}>
            <IconUpload aria-hidden="true" />
            {busy ? "Importando…" : "Importar imagens"}
          </TextButton>
          {!touch && (
            <TextButton onClick={() => folderRef.current?.click()} disabled={busy}>
              <IconFolder aria-hidden="true" />
              Importar pasta
            </TextButton>
          )}
        </div>
        {errors.map((error) => (
          <PanelError key={error} role="alert">
            {error}
          </PanelError>
        ))}
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={IMAGE_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            chooseImages([...(event.currentTarget.files ?? [])]);
            event.currentTarget.value = "";
          }}
        />
        <input
          ref={folderRef}
          type="file"
          {...{ webkitdirectory: "" }}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            chooseImages([...(event.currentTarget.files ?? [])]);
            event.currentTarget.value = "";
          }}
        />
        {review && (
          <ImportReview
            files={review}
            onImport={(images) => {
              setReview(null);
              void importImages(images);
            }}
            onClose={() => setReview(null)}
          />
        )}
        {entries.length === 0 ? (
          <PanelNote>
            {search
              ? "Nenhum item tem esse nome."
              : kind === "token"
                ? "Importe retratos para criar tokens, depois arraste um para o mapa ou clique para pôr no centro."
                : "Importe imagens de móveis, portas e objetos para pôr no mapa."}
          </PanelNote>
        ) : (
          <VirtualTiles
            items={entries}
            key={`${kind}-${touch}`}
            columns={touch ? 1 : COLUMNS}
            rowHeight={touch ? 74 : ROW_HEIGHT}
            itemKey={(entry) => entry.id}
          >
            {(entry) => (
              <div className="group relative min-h-0 min-w-0 pointer-coarse:flex pointer-coarse:items-center pointer-coarse:gap-1.5">
                <button
                  type="button"
                  className="grid size-full min-w-0 gap-1 p-1 text-left text-text bg-bg border border-line rounded-md cursor-grab not-pointer-coarse:grid-rows-[minmax(0,1fr)_auto] pointer-coarse:grid-cols-[56px_minmax(0,1fr)] pointer-coarse:grid-rows-[auto] pointer-coarse:items-center pointer-coarse:content-center pointer-coarse:gap-x-2.5 hover:border-line-strong focus-visible:border-line-strong focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-1"
                  title={entry.name}
                  draggable
                  aria-label={
                    kind === "token" && count > 1
                      ? `Pôr ${count} ${entry.name} no mapa`
                      : `Pôr ${entry.name} no mapa`
                  }
                  onClick={() => onPlace({ kind, id: entry.id }, kind === "token" ? count : 1)}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "copy";
                    event.dataTransfer.setData(
                      LIBRARY_MIME,
                      JSON.stringify({ kind, id: entry.id }),
                    );
                  }}
                >
                  <span className="grid place-items-center min-h-0 w-full overflow-hidden bg-bg [&_img]:size-full [&_img]:min-h-0 [&_img]:object-contain pointer-coarse:row-[1/span_2] pointer-coarse:h-14">
                    {entry.image ? (
                      <img src={entry.image} alt="" draggable={false} />
                    ) : (
                      <span className="[font:700_var(--text-touch)/1_var(--font-sans)] text-text">
                        {firstLetter(entry.name)}
                      </span>
                    )}
                  </span>
                  <span className="overflow-hidden [font:700_var(--text-micro)/1.2_var(--font-sans)] text-ellipsis whitespace-nowrap pointer-coarse:text-[length:var(--text-sm)] pointer-coarse:last:row-[1/span_2]">
                    {entry.name}
                  </span>
                  {entry.source && (
                    <span className="justify-self-start px-1 [font:600_var(--text-xs)/14px_var(--font-sans)] text-muted border border-line rounded-sm pointer-coarse:col-2">
                      {entry.source}
                    </span>
                  )}
                </button>
                {!entry.source && (
                  <>
                    <button
                      type="button"
                      className="absolute top-1.5 grid place-items-center size-6 p-0 rounded-sm text-on-brand bg-brand border-0 [&_svg]:size-[13px] transition-opacity duration-(--duration-state) ease-(--ease-out) [@media(hover:hover)]:not-focus-visible:not-group-hover:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2 pointer-coarse:static pointer-coarse:size-11 pointer-coarse:flex-none pointer-coarse:text-muted pointer-coarse:bg-raised pointer-coarse:border pointer-coarse:border-line pointer-coarse:[&_svg]:size-[17px] left-1.5"
                      aria-label={`Renomear ${entry.name}`}
                      onClick={() => setRenaming({ kind, id: entry.id, name: entry.name })}
                    >
                      <IconPencil aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="absolute top-1.5 grid place-items-center size-6 p-0 rounded-sm text-on-brand bg-brand border-0 [&_svg]:size-[13px] transition-opacity duration-(--duration-state) ease-(--ease-out) [@media(hover:hover)]:not-focus-visible:not-group-hover:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2 pointer-coarse:static pointer-coarse:size-11 pointer-coarse:flex-none pointer-coarse:text-muted pointer-coarse:bg-raised pointer-coarse:border pointer-coarse:border-line pointer-coarse:[&_svg]:size-[17px] right-1.5"
                      aria-label={`Tirar ${entry.name} da biblioteca`}
                      onClick={() =>
                        edit(
                          (current) => removeLibraryItem(current, kind, entry.id),
                          `${entry.name} saiu da biblioteca.`,
                        )
                      }
                    >
                      <IconTrash aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            )}
          </VirtualTiles>
        )}
        {renaming && (
          <RenameItem
            item={renaming}
            onRename={(name) =>
              edit(
                (current) => renameLibraryItem(current, renaming.kind, renaming.id, name),
                `${renaming.name} agora se chama ${name}.`,
              )
            }
            onClose={() => setRenaming(null)}
          />
        )}
      </div>
    </Card>
  );
}
