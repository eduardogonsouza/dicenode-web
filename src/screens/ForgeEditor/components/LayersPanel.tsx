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
import { FORGE_EDITOR_PANEL_TITLE, FORGE_EDITOR_ICON } from "@/components/forgeEditorClasses";

const FORGE_EDITOR_LAYER_RENAME =
  "flex-1 min-w-0 h-7.5 py-0 px-1.5 [font:500_var(--text-sm)/1_var(--font-sans)] text-text bg-bg border border-solid border-brand rounded-sm [outline:none]";

const FORGE_EDITOR_LAYERS = "flex flex-col gap-0.5";

const FORGE_EDITOR_LAYER =
  "flex items-center gap-0.5 min-h-9.5 py-0 px-0.5 border border-solid [border-color:transparent] rounded-sm [&:hover:not([data-selected])]:bg-hover data-selected:bg-brand-soft data-selected:border-brand";

const FORGE_EDITOR_LAYER_NAME = [
  "in-data-hidden:[opacity:0.5] flex flex-1 items-center gap-2 min-w-0 h-8.5 py-0 px-1.5 text-left",
  "[font:500_var(--text-sm)/1_var(--font-sans)] text-text cursor-pointer [&_span]:overflow-hidden [&_span]:text-ellipsis",
  "[&_span]:whitespace-nowrap [&_svg]:flex-none [&_svg]:w-4 [&_svg]:h-4 [&_svg]:text-muted",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:-2px]",
].join(" ");

const FORGE_EDITOR_PANEL_ACTIONS = "grid gap-2 mt-2.5 pt-2.5 [border-top:1px_solid_var(--line)]";

const FORGE_EDITOR_LAYER_CREATE = "grid grid-cols-2 gap-1.5";

const FORGE_EDITOR_LAYER_ADD = [
  "inline-flex items-center justify-center gap-1.5 min-h-[var(--control-height,34px)] py-0 px-2.5",
  "[font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-raised border border-solid border-line-strong rounded-sm",
  "cursor-pointer [&_svg]:w-4 [&_svg]:h-4 [&_svg]:text-muted hover:bg-hover-raised hover:border-muted hover:[&_svg]:text-text",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]",
].join(" ");

const FORGE_EDITOR_LAYER_ORDER = "flex items-center gap-0.5";

const FORGE_EDITOR_ICON_DANGER =
  "ml-auto [&:not(:disabled):not(:hover):not([aria-pressed=true])]:text-danger";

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
      className={FORGE_EDITOR_LAYER_RENAME}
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
      <h2 className={FORGE_EDITOR_PANEL_TITLE}>Camadas</h2>
      <ul className={FORGE_EDITOR_LAYERS} aria-label="Camadas">
        {layers.map((row) => {
          const Glyph = KIND_ICON[row.kind];
          return (
            <li
              key={row.uid}
              className={FORGE_EDITOR_LAYER}
              data-selected={row.selected || undefined}
              data-hidden={!row.visible || undefined}
            >
              <IconButton
                className={FORGE_EDITOR_ICON}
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
                  className={FORGE_EDITOR_LAYER_NAME}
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
                className={FORGE_EDITOR_ICON}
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
      <div className={FORGE_EDITOR_PANEL_ACTIONS}>
        <div className={FORGE_EDITOR_LAYER_CREATE} role="group" aria-label="Adicionar camada">
          <button
            type="button"
            className={FORGE_EDITOR_LAYER_ADD}
            onClick={() => onCommand("newText")}
          >
            <IconTypography aria-hidden="true" />
            Texto
          </button>
          <button type="button" className={FORGE_EDITOR_LAYER_ADD} onClick={onImage}>
            <IconPhotoPlus aria-hidden="true" />
            Imagem
          </button>
        </div>
        <div
          className={FORGE_EDITOR_LAYER_ORDER}
          role="group"
          aria-label="Ações da camada selecionada"
        >
          <IconButton
            className={FORGE_EDITOR_ICON}
            label="Subir camada"
            disabled={!hasSelection}
            onClick={() => onCommand("forward")}
          >
            <IconChevronUp aria-hidden="true" />
          </IconButton>
          <IconButton
            className={FORGE_EDITOR_ICON}
            label="Descer camada"
            disabled={!hasSelection}
            onClick={() => onCommand("backward")}
          >
            <IconChevronDown aria-hidden="true" />
          </IconButton>
          <IconButton
            className={FORGE_EDITOR_ICON}
            label="Duplicar camada"
            disabled={!hasSelection}
            onClick={() => onCommand("duplicate")}
          >
            <IconCopy aria-hidden="true" />
          </IconButton>
          <IconButton
            className={`${FORGE_EDITOR_ICON} ${FORGE_EDITOR_ICON_DANGER}`}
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
