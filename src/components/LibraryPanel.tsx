import { IconTrash, IconUpload } from "@tabler/icons-react";
import { useDeferredValue, useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/browser";
import { Card } from "@/components/Card";
import { SearchField } from "@/components/SearchField";
import {
  IMAGE_ACCEPT,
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
  tokenItemFrom,
} from "@/utils/tabletop/model/library";
import { LIBRARY_MIME } from "@/components/Board";
import { initials, plural } from "@/utils/format";
import { searchBy } from "@/utils/search";
import type { AccountLibraryEntry, LibraryDrop } from "@/types/editor";
import type { EntityKind, TabletopDocument } from "@/types/tabletop";
import { Choice, NumberInput } from "@/components/PaperControls";
import { MAX_LIBRARY_ITEMS, MAX_PLACE_COUNT } from "@/utils/tabletop/model/limits";
import { clamp } from "@/utils/schema";
import { VirtualTiles } from "./VirtualTiles";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import {
  PANEL_ACTIONS,
  PANEL_BODY,
  PANEL_FILE_INPUT,
  PANEL_MUTED,
  PANEL_ERROR,
} from "@/components/panelClasses";
import { TextButton } from "@/components/TextButton";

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

const TILE_WRAP_CLASS =
  "group relative min-h-0 min-w-0 pointer-coarse:flex pointer-coarse:items-center pointer-coarse:gap-1.5";

const TILE_CLASS = [
  "grid size-full min-w-0 gap-1 p-1 text-left text-text bg-bg border border-line rounded-md cursor-grab",
  "not-pointer-coarse:grid-rows-[minmax(0,1fr)_auto]",
  "pointer-coarse:grid-cols-[56px_minmax(0,1fr)] pointer-coarse:grid-rows-[auto]",
  "pointer-coarse:items-center pointer-coarse:content-center pointer-coarse:gap-x-2.5",
  "hover:border-line-strong",
  "focus-visible:border-line-strong focus-visible:outline-2 focus-visible:outline-solid",
  "focus-visible:outline-brand focus-visible:outline-offset-1",
].join(" ");

const TILE_ART_CLASS = [
  "grid place-items-center min-h-0 w-full overflow-hidden bg-bg",
  "[&_img]:size-full [&_img]:min-h-0 [&_img]:object-contain",
  "pointer-coarse:row-[1/span_2] pointer-coarse:h-14",
].join(" ");

const TILE_INITIALS_CLASS = "[font:700_var(--text-touch)/1_var(--font-sans)] text-text";

const TILE_SOURCE_CLASS =
  "justify-self-start px-1 [font:600_var(--text-xs)/14px_var(--font-sans)] text-muted border border-line rounded-sm pointer-coarse:col-2";

const TILE_NAME_CLASS = [
  "overflow-hidden [font:700_var(--text-micro)/1.2_var(--font-sans)] text-ellipsis whitespace-nowrap",
  "pointer-coarse:text-[length:var(--text-sm)] pointer-coarse:last:row-[1/span_2]",
].join(" ");

const TILE_REMOVE_CLASS = [
  "absolute top-1.5 right-1.5 grid place-items-center size-6 p-0 rounded-sm",
  "text-on-brand bg-brand border-0 [&_svg]:size-[13px]",
  "transition-opacity duration-(--duration-state) ease-(--ease-out)",
  "[@media(hover:hover)]:not-focus-visible:not-group-hover:opacity-0",
  "[@media(hover:hover)]:group-hover:opacity-100",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2",
  "pointer-coarse:static pointer-coarse:size-11 pointer-coarse:flex-none pointer-coarse:text-muted",
  "pointer-coarse:bg-raised pointer-coarse:border pointer-coarse:border-line pointer-coarse:[&_svg]:size-[17px]",
].join(" ");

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
  const [errors, setErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const search = useDeferredValue(query);
  const entries = searchBy(libraryEntries(document, kind, account), search, ["name"]);

  const importImages = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }
    setBusy(true);
    const accepted = [...files].slice(0, libraryRoom(document, kind));
    const leftOut = files.length - accepted.length;
    const { drafts, errors: failures } = await readImageFiles(
      accepted,
      kind === "token" ? TOKEN_IMAGE_SIZE : OBJECT_IMAGE_SIZE,
    );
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

  return (
    <Card label="Biblioteca" meta={plural(entries.length, "item", "itens")}>
      <div className={PANEL_BODY}>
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
        <div className={PANEL_ACTIONS}>
          <TextButton onClick={() => fileRef.current?.click()} disabled={busy}>
            <IconUpload aria-hidden="true" />
            {busy ? "Importando…" : "Importar imagens"}
          </TextButton>
        </div>
        {errors.map((error) => (
          <p key={error} className={PANEL_ERROR} role="alert">
            {error}
          </p>
        ))}
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={IMAGE_ACCEPT}
          className={PANEL_FILE_INPUT}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void importImages(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
        {entries.length === 0 ? (
          <p className={PANEL_MUTED}>
            {search
              ? "Nenhum item tem esse nome."
              : kind === "token"
                ? "Importe retratos para criar tokens, depois arraste um para o mapa ou clique para pôr no centro."
                : "Importe imagens de móveis, portas e objetos para pôr no mapa."}
          </p>
        ) : (
          <VirtualTiles
            items={entries}
            key={`${kind}-${touch}`}
            columns={touch ? 1 : COLUMNS}
            rowHeight={touch ? 74 : ROW_HEIGHT}
            itemKey={(entry) => entry.id}
          >
            {(entry) => (
              <div className={TILE_WRAP_CLASS}>
                <button
                  type="button"
                  className={TILE_CLASS}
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
                  <span className={TILE_ART_CLASS}>
                    {entry.image ? (
                      <img src={entry.image} alt="" draggable={false} />
                    ) : (
                      <span className={TILE_INITIALS_CLASS}>{initials(entry.name)}</span>
                    )}
                  </span>
                  <span className={TILE_NAME_CLASS}>{entry.name}</span>
                  {entry.source && <span className={TILE_SOURCE_CLASS}>{entry.source}</span>}
                </button>
                {!entry.source && (
                  <button
                    type="button"
                    className={TILE_REMOVE_CLASS}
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
                )}
              </div>
            )}
          </VirtualTiles>
        )}
      </div>
    </Card>
  );
}
