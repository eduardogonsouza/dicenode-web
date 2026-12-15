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
import { MAX_PLACE_COUNT } from "@/utils/tabletop/model/limits";
import { clamp } from "@/utils/schema";
import { VirtualTiles } from "./VirtualTiles";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import styles from "@/styles/tabletop.module.scss";
import { TextButton } from "@/components/TextButton";
import sheet from "@/styles/components.module.scss";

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
    const { drafts, errors: failures } = await readImageFiles(
      files,
      kind === "token" ? TOKEN_IMAGE_SIZE : OBJECT_IMAGE_SIZE,
    );
    setBusy(false);
    setErrors(failures);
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
        <SearchField label="Procurar na biblioteca" value={query} onChange={setQuery} />
        {kind === "token" && (
          <NumberInput
            label="Quantos pôr no clique"
            value={count}
            min={1}
            max={MAX_PLACE_COUNT}
            onCommit={(value) => setCount(clamp(Math.round(value), 1, MAX_PLACE_COUNT))}
          />
        )}
        <div className={styles.panelActions}>
          <TextButton onClick={() => fileRef.current?.click()} disabled={busy}>
            <IconUpload aria-hidden="true" />
            {busy ? "Importando…" : "Importar imagens"}
          </TextButton>
        </div>
        {errors.map((error) => (
          <p key={error} className={sheet.sheetError} role="alert">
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
          <p className={sheet.sheetMuted}>
            {search
              ? "Nada com esse nome."
              : kind === "token"
                ? "Importe retratos para virar tokens. Arraste o item para o mapa ou clique para pôr no centro."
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
              <div className={styles.panelTileWrap}>
                <button
                  type="button"
                  className={styles.panelTile}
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
                  <span className={styles.panelTileArt}>
                    {entry.image ? (
                      <img src={entry.image} alt="" draggable={false} />
                    ) : (
                      <span className={styles.panelTileInitials}>{initials(entry.name)}</span>
                    )}
                  </span>
                  <span className={styles.panelTileName}>{entry.name}</span>
                  {entry.source && <span className={styles.panelTileSource}>{entry.source}</span>}
                </button>
                {!entry.source && (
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
            )}
          </VirtualTiles>
        )}
      </div>
    </Card>
  );
}
