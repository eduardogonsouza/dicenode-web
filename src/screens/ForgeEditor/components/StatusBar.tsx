import { FORGE_IMAGES } from "@/utils/forge/credits";
import { useEditorLive } from "@/utils/forge/editor/store";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import type { ForgeImage } from "@/types/forge";
import styles from "@/styles/forgeEditor.module.scss";

interface StatusBarProps {
  engine: EditorEngine;
  doc: { w: number; h: number };
  hint: string;
  images: readonly ForgeImage[];
}

export function StatusBar({ engine, doc, hint, images }: StatusBarProps) {
  const live = useEditorLive(engine);
  return (
    <footer className={`${styles.forgeEditorDark} ${styles.forgeEditorStatus}`}>
      <output aria-label="Zoom">{Math.round(live.viewport[0] * 100)}%</output>
      <output aria-label="Tamanho do documento">
        {doc.w} × {doc.h} px
      </output>
      <output className={styles.forgeEditorHideMedium} aria-label="Posição do cursor">
        {live.pointer ? `x ${live.pointer.x}  y ${live.pointer.y}` : "x –  y –"}
      </output>
      <span className={styles.forgeEditorStatusHint} role="status">
        {hint}
      </span>
      {images.length > 0 && (
        <span className={styles.forgeEditorHideMedium}>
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
