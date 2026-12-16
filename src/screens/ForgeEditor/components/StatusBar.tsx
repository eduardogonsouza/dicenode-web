import { FORGE_IMAGES } from "@/utils/forge/credits";
import { useEditorLive } from "@/utils/forge/editor/store";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import type { ForgeImage } from "@/types/forge";
import { FORGE_EDITOR_DARK } from "@/components/forgeEditorClasses";

const FORGE_EDITOR_STATUS = [
  "absolute z-4 left-[var(--edge)] right-[calc(var(--panel)_+_var(--edge)_*_2)] bottom-[var(--edge)] flex items-center gap-3.5",
  "min-w-0 h-7 py-0 px-2.5 whitespace-nowrap [font:400_var(--text-xs)/1_var(--font-sans)] text-muted [&_output]:tabular-nums",
  "[&_a]:underline [&_a]:[text-underline-offset:2px] max-md:hidden",
].join(" ");

const FORGE_EDITOR_STATUS_HINT = "flex-1 min-w-0 overflow-hidden text-ellipsis text-text";

const WIDE_STATUS = "max-[1321px]:hidden";

interface StatusBarProps {
  engine: EditorEngine;
  doc: { w: number; h: number };
  hint: string;
  images: readonly ForgeImage[];
}

export function StatusBar({ engine, doc, hint, images }: StatusBarProps) {
  const live = useEditorLive(engine);
  return (
    <footer className={`${FORGE_EDITOR_DARK} ${FORGE_EDITOR_STATUS}`}>
      <output aria-label="Zoom">{Math.round(live.viewport[0] * 100)}%</output>
      <output aria-label="Tamanho do documento">
        {doc.w} × {doc.h} px
      </output>
      <output className={WIDE_STATUS} aria-label="Posição do cursor">
        {live.pointer ? `x ${live.pointer.x}  y ${live.pointer.y}` : "x –  y –"}
      </output>
      <span className={FORGE_EDITOR_STATUS_HINT} role="status">
        {hint}
      </span>
      {images.length > 0 && (
        <span className={WIDE_STATUS}>
          Imagens:{" "}
          {images.map((image, index) => (
            <span key={image}>
              {index > 0 && ", "}
              <a href={FORGE_IMAGES[image].page} target="_blank" rel="noreferrer">
                {FORGE_IMAGES[image].author} ({FORGE_IMAGES[image].license})
              </a>
            </span>
          ))}
        </span>
      )}
    </footer>
  );
}
