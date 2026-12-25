import { useEffect, useRef, useState, type ComponentProps } from "react";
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
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { Button } from "@/components/Button";
import type { EditorCommand, LayerKind, LayerRow } from "@/types/forge";
import { ForgeEditorIcon } from "@/components/ForgeEditorParts";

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
  onClose?: () => void;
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
      className="flex-1 min-w-0 h-7.5 py-0 px-1.5 [font:500_var(--text-sm)/1_var(--font-sans)] text-text bg-bg border border-solid border-brand rounded-sm [outline:none]"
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
  onClose,
}: LayersPanelProps) {
  const [renaming, setRenaming] = useState<string | null>(null);
  return (
    <>
      <div className="flex items-center justify-between min-h-[var(--control-height,32px)]">
        <h2 className="[font:700_var(--text-lg)/1.2_var(--font-sans)]">Camadas</h2>
        {onClose && (
          <Button
            tone="ghost"
            className="w-[var(--control-height,32px)] min-h-[var(--control-height,32px)] px-0"
            aria-label="Fechar camadas"
            onClick={onClose}
          >
            <IconX aria-hidden="true" />
          </Button>
        )}
      </div>
      <ul className="flex flex-col mt-2" aria-label="Camadas">
        {layers.map((row) => {
          const Glyph = KIND_ICON[row.kind];
          return (
            <li
              key={row.uid}
              className="flex items-center rounded-sm [&:hover:not([data-selected])]:bg-hover data-selected:bg-brand-soft data-selected:[box-shadow:inset_0_0_0_1px_var(--brand)]"
              data-selected={row.selected || undefined}
              data-hidden={!row.visible || undefined}
            >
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
                  className="in-data-hidden:[opacity:0.5] flex flex-1 items-center gap-2.5 min-w-0 min-h-11 py-0 px-2.5 text-left [font:600_var(--text-md)/1.3_var(--font-sans)] text-text cursor-pointer [&_span]:overflow-hidden [&_span]:text-ellipsis [&_span]:whitespace-nowrap [&_svg]:flex-none [&_svg]:w-4.5 [&_svg]:h-4.5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:-2px]"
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
              <ForgeEditorIcon
                className="bg-transparent border-transparent"
                label={`${row.visible ? "Ocultar" : "Mostrar"} ${row.name}`}
                onClick={() => onToggle(row.uid, "visible")}
              >
                {row.visible ? <IconEye aria-hidden="true" /> : <IconEyeOff aria-hidden="true" />}
              </ForgeEditorIcon>
              <ForgeEditorIcon
                className="bg-transparent border-transparent"
                label={`${row.locked ? "Destravar" : "Travar"} ${row.name}`}
                aria-pressed={row.locked}
                onClick={() => onToggle(row.uid, "lockedLayer")}
              >
                {row.locked ? <IconLock aria-hidden="true" /> : <IconLockOpen aria-hidden="true" />}
              </ForgeEditorIcon>
            </li>
          );
        })}
      </ul>
      <div className="grid gap-2 mt-2.5 pt-2.5 [border-top:1px_solid_var(--line)]">
        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Adicionar camada">
          <ForgeEditorLayerAdd type="button" onClick={() => onCommand("newText")}>
            <IconTypography aria-hidden="true" />
            Texto
          </ForgeEditorLayerAdd>
          <ForgeEditorLayerAdd type="button" onClick={onImage}>
            <IconPhotoPlus aria-hidden="true" />
            Imagem
          </ForgeEditorLayerAdd>
        </div>
        <div
          className="flex items-center gap-0.5"
          role="group"
          aria-label="Ações da camada selecionada"
        >
          <ForgeEditorIcon
            label="Subir camada"
            disabled={!hasSelection}
            onClick={() => onCommand("forward")}
          >
            <IconChevronUp aria-hidden="true" />
          </ForgeEditorIcon>
          <ForgeEditorIcon
            label="Descer camada"
            disabled={!hasSelection}
            onClick={() => onCommand("backward")}
          >
            <IconChevronDown aria-hidden="true" />
          </ForgeEditorIcon>
          <ForgeEditorIcon
            label="Duplicar camada"
            disabled={!hasSelection}
            onClick={() => onCommand("duplicate")}
          >
            <IconCopy aria-hidden="true" />
          </ForgeEditorIcon>
          <ForgeEditorIcon
            className={`ml-auto [&:not(:disabled):not(:hover):not([aria-pressed=true])]:text-danger`}
            label="Apagar camada"
            disabled={!hasSelection}
            onClick={() => onCommand("remove")}
          >
            <IconTrash aria-hidden="true" />
          </ForgeEditorIcon>
        </div>
      </div>
    </>
  );
}

function ForgeEditorLayerAdd({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      className="inline-flex items-center justify-center gap-1.5 min-h-[var(--control-height,34px)] py-0 px-2.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-raised border border-solid border-line-strong rounded-sm cursor-pointer [&_svg]:w-4 [&_svg]:h-4 [&_svg]:text-muted hover:bg-hover-raised hover:border-muted hover:[&_svg]:text-text focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]"
      {...props}
    >
      {children}
    </button>
  );
}
