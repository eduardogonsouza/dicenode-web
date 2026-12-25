import { IconPlus, IconUpload } from "@tabler/icons-react";
import { ImportReview } from "@/components/ImportReview";
import type { ImageDraft, LibraryEntry } from "@/utils/tabletop/model/library";
import { Button } from "@/components/Button";
import { Dialog, DialogActions } from "@/components/Dialog";
import { OptionsMenu } from "@/components/OptionsMenu";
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
import { NumberInput } from "@/components/PaperControls";
import { MAX_LIBRARY_ITEMS, MAX_PLACE_COUNT } from "@/utils/tabletop/model/limits";
import { clamp, MAX_TEXT } from "@/utils/schema";
import { useCompactLayout } from "@/utils/tabletop/editor/layout";
import { VirtualTiles } from "./VirtualTiles";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import { PanelNote, PanelError } from "@/components/PanelText";

interface LibraryPanelProps {
  document: TabletopDocument;
  edit: EditDocument;
  account?: AccountLibraryEntry[];
  onPlace: (drop: LibraryDrop, count: number) => void;
}

const ROW_HEIGHT = 64;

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

interface LibraryRowProps {
  entry: LibraryEntry;
  kind: EntityKind;
  count: number;
  onPlace: () => void;
  onRename: () => void;
  onRemove: () => void;
}

function LibraryRow({ entry, kind, count, onPlace, onRename, onRemove }: LibraryRowProps) {
  return (
    <div className="flex min-w-0 bg-bg border border-line rounded-md hover:border-line-strong">
      <button
        type="button"
        className="flex flex-1 items-center gap-2.5 min-w-0 py-[7px] pl-2 pr-2.5 text-left text-text bg-transparent border-0 rounded-md cursor-grab [transition:background-color_var(--duration-state)_var(--ease-out)] hover:bg-[#000] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-[-2px] [&>svg]:flex-none [&>svg]:size-[18px]"
        title={entry.name}
        draggable
        aria-label={count > 1 ? `Pôr ${count} ${entry.name} no mapa` : `Pôr ${entry.name} no mapa`}
        onClick={onPlace}
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "copy";
          event.dataTransfer.setData(LIBRARY_MIME, JSON.stringify({ kind, id: entry.id }));
        }}
      >
        <span
          className="grid flex-none place-items-center size-10 overflow-hidden bg-raised border border-line-strong data-[kind=token]:rounded-full data-[kind=object]:rounded-sm [&_img]:size-full data-[kind=token]:[&_img]:object-cover data-[kind=object]:[&_img]:object-contain"
          data-kind={kind}
        >
          {entry.image ? (
            <img src={entry.image} alt="" draggable={false} />
          ) : (
            <span className="[font:700_var(--text-lg)/1_var(--font-sans)]">
              {firstLetter(entry.name)}
            </span>
          )}
        </span>
        <span className="grid flex-1 min-w-0">
          <strong className="truncate [font:600_var(--text-md)/1.35_var(--font-sans)]">
            {entry.name}
          </strong>
          {entry.source && (
            <span className="truncate [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
              {entry.source}
            </span>
          )}
        </span>
        <IconPlus aria-hidden="true" stroke={1.8} />
      </button>
      {!entry.source && (
        <OptionsMenu
          label={`Opções de ${entry.name}`}
          triggerClassName="grid flex-none place-items-center w-9 pointer-coarse:w-11 p-0 text-muted bg-transparent border-0 rounded-md cursor-pointer hover:text-text hover:bg-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-[-2px] [&_svg]:size-[18px]"
          options={[
            { label: `Renomear ${entry.name}`, onSelect: onRename },
            { label: `Tirar ${entry.name} da biblioteca`, onSelect: onRemove, danger: true },
          ]}
        />
      )}
    </div>
  );
}

function leftOutNotice(count: number, kind: EntityKind) {
  const limit = MAX_LIBRARY_ITEMS.toLocaleString("pt-BR");
  const items = kind === "token" ? "tokens" : "objetos";
  return `${plural(count, "imagem ficou", "imagens ficaram")} de fora: a biblioteca aceita até ${limit} ${items}. Tire alguns e importe o resto.`;
}

export function LibraryPanel({ document, edit, account = [], onPlace }: LibraryPanelProps) {
  const touch = useMediaQuery("(pointer: coarse)");
  const compact = useCompactLayout();
  const [kind, setKind] = useState<EntityKind>("token");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [tokenCount, setTokenCount] = useState(1);
  const [renaming, setRenaming] = useState<RenamingItem | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const [review, setReview] = useState<File[] | null>(null);
  const search = useDeferredValue(query);
  const entries = searchBy(libraryEntries(document, kind, account), search, ["name"]);
  const count = kind === "token" ? tokenCount : 1;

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

  const pickImages = () => !busy && fileRef.current?.click();

  return (
    <Card
      label="Biblioteca"
      title={kind === "token" ? "Pôr na cena" : "Pôr objetos na cena"}
      meta={
        <OptionsMenu
          label="Opções da biblioteca"
          square
          options={[
            {
              label: kind === "token" ? "Ver objetos" : "Ver tokens",
              onSelect: () => {
                setKind(kind === "token" ? "object" : "token");
                setErrors([]);
              },
            },
            { label: "Importar imagens", onSelect: pickImages },
            ...(touch
              ? []
              : [
                  {
                    label: "Importar pasta",
                    onSelect: () => !busy && folderRef.current?.click(),
                  },
                ]),
          ]}
        />
      }
    >
      <div
        className="flex flex-col gap-3 min-h-0"
        data-fill={compact ? undefined : ""}
        data-token-list={compact ? undefined : ""}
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
        <SearchField
          label="Procurar na biblioteca"
          placeholder={kind === "token" ? "Criatura ou agente" : "Nome do objeto"}
          value={query}
          onChange={setQuery}
          tone="desk"
        />
        {busy && <PanelNote role="status">Importando imagens…</PanelNote>}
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
        {entries.length > 0 ? (
          <VirtualTiles
            items={entries}
            key={kind}
            columns={1}
            rowHeight={ROW_HEIGHT}
            itemKey={(entry) => entry.id}
          >
            {(entry) => (
              <LibraryRow
                entry={entry}
                kind={kind}
                count={count}
                onPlace={() => onPlace({ kind, id: entry.id }, count)}
                onRename={() => setRenaming({ kind, id: entry.id, name: entry.name })}
                onRemove={() =>
                  edit(
                    (current) => removeLibraryItem(current, kind, entry.id),
                    `${entry.name} saiu da biblioteca.`,
                  )
                }
              />
            )}
          </VirtualTiles>
        ) : search ? (
          <PanelNote>Nenhum item tem esse nome.</PanelNote>
        ) : (
          <>
            <PanelNote>
              {kind === "token"
                ? "Importe retratos para criar tokens, depois arraste um para o mapa ou clique para pôr no centro."
                : "Importe imagens de móveis, portas e objetos para pôr no mapa."}
            </PanelNote>
            <Button onClick={pickImages} disabled={busy}>
              <IconUpload aria-hidden="true" />
              Importar imagens
            </Button>
          </>
        )}
        {kind === "token" && entries.length > 0 && (
          <NumberInput
            label="Quantos pôr a cada clique"
            value={tokenCount}
            min={1}
            max={MAX_PLACE_COUNT}
            onCommit={(value) => setTokenCount(clamp(Math.round(value), 1, MAX_PLACE_COUNT))}
          />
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
