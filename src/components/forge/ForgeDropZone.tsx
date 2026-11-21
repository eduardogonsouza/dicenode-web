import { IconArrowBarToDown } from "@tabler/icons-react";
import { useState } from "react";
import { FileUploader } from "react-drag-drop-files";
import styles from "@/styles/forge.module.scss";

interface ForgeDropZoneProps {
  shape: "full" | "strip";
  onFiles: (files: File[]) => void;
  pending?: boolean;
}

const HIDDEN = { display: "none" };

function asList(files: File | File[]): File[] {
  return files instanceof File ? [files] : [...files];
}

function headline(pending: boolean, dragging: boolean) {
  if (pending) return "Mandando…";
  return dragging ? "Solte para mandar" : "Arraste os arquivos para cá";
}

export function ForgeDropZone({ shape, onFiles, pending = false }: ForgeDropZoneProps) {
  const [dragging, setDragging] = useState(false);
  return (
    <FileUploader
      multiple
      name={`forja-${shape}`}
      classes={styles.forgeDrop}
      disabled={pending}
      dropMessageStyle={HIDDEN}
      onDraggingStateChange={setDragging}
      handleChange={(files) => onFiles(asList(files))}
    >
      <span
        className={styles.forgeDropBody}
        data-shape={shape}
        data-dragging={dragging || undefined}
      >
        <IconArrowBarToDown aria-hidden="true" />
        <b>{headline(pending, dragging)}</b>
        <small>ou clique para escolher</small>
        {shape === "full" && (
          <small>PDF, imagem (PNG, JPEG, WebP, GIF), texto (.txt) ou markdown (.md)</small>
        )}
      </span>
    </FileUploader>
  );
}
