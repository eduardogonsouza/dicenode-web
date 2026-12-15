import { useEffect, useRef, useState } from "react";
import {
  IconBrush,
  IconChevronDown,
  IconChevronUp,
  IconCircle,
  IconCopy,
  IconEye,
  IconEyeOff,
  IconLine,
  IconLock,
  IconLockOpen,
  IconPhoto,
  IconPhotoPlus,
  IconSquare,
  IconTrash,
  IconTypography,
  type Icon,
} from "@tabler/icons-react";
import { IconButton } from "@/components/IconButton";
import type { EditorCommand, LayerKind, LayerRow } from "@/types/forge";
import styles from "@/styles/forgeEditor.module.scss";

const KIND_ICON: Record<LayerKind, Icon> = {
  text: IconTypography,
  rect: IconSquare,
  ellipse: IconCircle,
  circle: IconCircle,
  line: IconLine,
  path: IconBrush,
  image: IconPhoto,
  other: IconSquare,
};

interface LayersPanelProps {
  layers: readonly LayerRow[];
  hasSelection: boolean;
  onSelect: (uid: string) => void;
  onToggle: (uid: string, flag: "visible" | "lockedLayer") => void;
  onRename: (uid: string, name: string) => void;
  onCommand: (id: EditorCommand) => void;
  onImage: () => void;
}

function RenameField({ row, onDone }: { row: LayerRow; onDone: (name: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);
  return (
    <input
      ref={input}
      className={styles.forgeEditorLayerRename}
      defaultValue={row.name}
      aria-label="Novo nome da camada"
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") onDone(event.currentTarget.value);
        if (event.key === "Escape") onDone(null);
      }}
      onBlur={(event) => onDone(event.currentTarget.value)}
    />
  );
}

export function LayersPanel({
  layers,
  hasSelection,
  onSelect,
  onToggle,
  onRename,
  onCommand,
  onImage,
}: LayersPanelProps) {
  const [renaming, setRenaming] = useState<string | null>(null);
  return (
    <>
      <h2 className={styles.forgeEditorPanelTitle}>Camadas</h2>
      <ul className={styles.forgeEditorLayers} aria-label="Camadas">
        {layers.map((row) => {
          const Glyph = KIND_ICON[row.kind];
          return (
            <li
              key={row.uid}
              className={styles.forgeEditorLayer}
              data-selected={row.selected || undefined}
              data-hidden={!row.visible || undefined}
            >
              <IconButton
                className={styles.forgeEditorIcon}
                label={`${row.visible ? "Ocultar" : "Mostrar"} ${row.name}`}
                onClick={() => onToggle(row.uid, "visible")}
              >
                {row.visible ? <IconEye aria-hidden="true" /> : <IconEyeOff aria-hidden="true" />}
              </IconButton>
              {renaming === row.uid ? (
                <RenameField
                  row={row}
                  onDone={(name) => {
                    setRenaming(null);
                    if (name !== null) onRename(row.uid, name);
                  }}
                />
              ) : (
                <button
                  type="button"
                  className={styles.forgeEditorLayerName}
                  title="Clique duas vezes para renomear"
                  onClick={() => onSelect(row.uid)}
                  onDoubleClick={() => setRenaming(row.uid)}
                  onKeyDown={(event) => {
                    if (event.key === "F2") setRenaming(row.uid);
                  }}
                >
                  <Glyph aria-hidden="true" />
                  <span>{row.name}</span>
                </button>
              )}
              <IconButton
                className={styles.forgeEditorIcon}
                label={`${row.locked ? "Destravar" : "Travar"} ${row.name}`}
                aria-pressed={row.locked}
                onClick={() => onToggle(row.uid, "lockedLayer")}
              >
                {row.locked ? <IconLock aria-hidden="true" /> : <IconLockOpen aria-hidden="true" />}
              </IconButton>
            </li>
          );
        })}
      </ul>
      <div className={styles.forgeEditorPanelActions}>
        <div className={styles.forgeEditorLayerCreate} role="group" aria-label="Adicionar camada">
          <button
            type="button"
            className={styles.forgeEditorLayerAdd}
            onClick={() => onCommand("newText")}
          >
            <IconTypography aria-hidden="true" />
            Texto
          </button>
          <button type="button" className={styles.forgeEditorLayerAdd} onClick={onImage}>
            <IconPhotoPlus aria-hidden="true" />
            Imagem
          </button>
        </div>
        <div
          className={styles.forgeEditorLayerOrder}
          role="group"
          aria-label="Ações da camada selecionada"
        >
          <IconButton
            className={styles.forgeEditorIcon}
            label="Subir camada"
            disabled={!hasSelection}
            onClick={() => onCommand("forward")}
          >
            <IconChevronUp aria-hidden="true" />
          </IconButton>
          <IconButton
            className={styles.forgeEditorIcon}
            label="Descer camada"
            disabled={!hasSelection}
            onClick={() => onCommand("backward")}
          >
            <IconChevronDown aria-hidden="true" />
          </IconButton>
          <IconButton
            className={styles.forgeEditorIcon}
            label="Duplicar camada"
            disabled={!hasSelection}
            onClick={() => onCommand("duplicate")}
          >
            <IconCopy aria-hidden="true" />
          </IconButton>
          <IconButton
            className={`${styles.forgeEditorIcon} ${styles.forgeEditorIconDanger}`}
            label="Apagar camada"
            disabled={!hasSelection}
            onClick={() => onCommand("remove")}
          >
            <IconTrash aria-hidden="true" />
          </IconButton>
        </div>
      </div>
    </>
  );
}
