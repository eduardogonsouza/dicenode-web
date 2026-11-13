import { useVirtualizer } from "@tanstack/react-virtual";
import { IconPlus, IconTrash, IconUpload } from "@tabler/icons-react";
import { useDeferredValue, useRef, useState } from "react";
import { PaperCard } from "@/components/PaperCard";
import {
  IMAGE_ACCEPT,
  OBJECT_IMAGE_SIZE,
  readImageFiles,
  TOKEN_IMAGE_SIZE,
} from "@/features/tabletop/editor/imageFiles";
import {
  addLibraryItems,
  objectItemFrom,
  removeLibraryItem,
  tokenItemFrom,
} from "@/features/tabletop/model/library";
import { LIBRARY_MIME } from "@/features/tabletop/stage/Board";
import { initials } from "@/features/tabletop/stage/shapes";
import { searchBy } from "@/lib/search";
import type { AccountLibraryEntry, LibraryDrop } from "@/types/editor";
import type { EntityKind, TabletopDocument } from "@/types/tabletop";
import { Choice, inputClass } from "@/components/PaperControls";
import type { EditDocument } from "./types";
import styles from "../../tabletop.module.scss";
import { TextButton } from "@/components/TextButton";

interface LibraryPanelProps {
  document: TabletopDocument;
  edit: EditDocument;
  account?: AccountLibraryEntry[];
  onPlace: (drop: LibraryDrop) => void;
}

interface LibraryEntry {
  id: string;
  name: string;
  image: string | null;
  fromArchive: boolean;
}

const COLUMNS = 3;
const ROW_HEIGHT = 118;

const KINDS = [
  { value: "token", label: "Tokens" },
  { value: "object", label: "Objetos" },
] as const;

function entriesOf(
  document: TabletopDocument,
  kind: EntityKind,
  account: AccountLibraryEntry[],
): LibraryEntry[] {
  const own = (kind === "token" ? document.tokenLibrary : document.objectLibrary).map(
    ({ id, name, imageDataUrl }) => ({ id, name, image: imageDataUrl, fromArchive: false }),
  );
  const ownIds = new Set(own.map((entry) => entry.id));
  const archived = account
    .filter((entry) => entry.kind === kind && !ownIds.has(entry.id))
    .map(({ id, name, image }) => ({ id, name, image, fromArchive: true }));
  return [...own, ...archived];
}

export function LibraryPanel({ document, edit, account = [], onPlace }: LibraryPanelProps) {
  const [kind, setKind] = useState<EntityKind>("token");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const search = useDeferredValue(query);
  const entries = searchBy(entriesOf(document, kind, account), search, ["name"]);
  const rows = Math.ceil(entries.length / COLUMNS);
  const virtualizer = useVirtualizer({
    count: rows,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 3,
  });

  const importImages = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }
    setBusy(true);
    const { drafts, errors: failures } = await readImageFiles(
      files,
      kind === "token" ? TOKEN_IMAGE_SIZE : OBJECT_IMAGE_SIZE,
    );
    setBusy(false);
    setErrors(failures);
    if (drafts.length > 0) {
      edit((current) =>
        kind === "token"
          ? addLibraryItems(current, drafts.map(tokenItemFrom), [])
          : addLibraryItems(current, [], drafts.map(objectItemFrom)),
      );
    }
  };

  return (
    <PaperCard label="Biblioteca" meta={`${entries.length} itens`}>
      <div className={styles.panelBody}>
        <Choice
          label="Tipo de item"
          value={kind}
          options={KINDS}
          onChange={(next) => {
            setKind(next);
            setErrors([]);
          }}
        />
        <input
          type="search"
          className={inputClass}
          aria-label="Procurar na biblioteca"
          placeholder="Procurar…"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        <div className={styles.panelActions}>
          <TextButton onClick={() => fileRef.current?.click()} disabled={busy}>
            <IconUpload aria-hidden="true" />
            {busy ? "Importando…" : "Importar imagens"}
          </TextButton>
          {kind === "token" && (
            <TextButton
              onClick={() =>
                edit((current) => addLibraryItems(current, [tokenItemFrom({ name: "Token" })], []))
              }
            >
              <IconPlus aria-hidden="true" />
              Token sem imagem
            </TextButton>
          )}
        </div>
        {errors.map((error) => (
          <p key={error} className={styles.panelError} role="alert">
            {error}
          </p>
        ))}
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={IMAGE_ACCEPT}
          className={styles.panelFile}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void importImages(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
        {entries.length === 0 ? (
          <p className={styles.panelHint}>
            {search
              ? "Nada com esse nome."
              : kind === "token"
                ? "Importe retratos para virar tokens. Arraste o item para o mapa ou clique para pôr no centro."
                : "Importe imagens de móveis, portas e objetos para pôr no mapa."}
          </p>
        ) : (
          <div ref={scrollRef} className={styles.panelScroller}>
            <div className={styles.panelVirtual} style={{ height: virtualizer.getTotalSize() }}>
              {virtualizer.getVirtualItems().map((row) => (
                <div
                  key={row.key}
                  className={`${styles.panelVirtualRow} ${styles.panelTiles}`}
                  style={{ transform: `translateY(${row.start}px)`, height: ROW_HEIGHT }}
                >
                  {entries
                    .slice(row.index * COLUMNS, row.index * COLUMNS + COLUMNS)
                    .map((entry) => (
                      <div key={entry.id} className={styles.panelTileWrap}>
                        <button
                          type="button"
                          className={styles.panelTile}
                          draggable
                          aria-label={`Pôr ${entry.name} no mapa`}
                          onClick={() => onPlace({ kind, id: entry.id })}
                          onDragStart={(event) => {
                            event.dataTransfer.effectAllowed = "copy";
                            event.dataTransfer.setData(
                              LIBRARY_MIME,
                              JSON.stringify({ kind, id: entry.id }),
                            );
                          }}
                        >
                          <span className={styles.panelTileArt}>
                            {entry.image ? (
                              <img src={entry.image} alt="" draggable={false} />
                            ) : (
                              <span className={styles.panelTileInitials}>
                                {initials(entry.name)}
                              </span>
                            )}
                          </span>
                          <span className={styles.panelTileName}>{entry.name}</span>
                          {entry.fromArchive && (
                            <span className={styles.panelTileSource}>Arquivo</span>
                          )}
                        </button>
                        {!entry.fromArchive && (
                          <button
                            type="button"
                            className={styles.panelTileRemove}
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
                    ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PaperCard>
  );
}
