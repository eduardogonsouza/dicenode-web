import { IconArrowBarToDown } from "@tabler/icons-react";
import { useState, type ChangeEvent, type DragEvent } from "react";
import styles from "@/styles/forge.module.scss";
import { FORGE_ACCEPT } from "@/utils/forge/files";

interface ForgeDropZoneProps {
  shape: "full" | "strip" | "line";
  onFiles: (files: File[]) => void;
  pending?: boolean;
  title?: string;
  touchTitle?: string;
}

function headline(pending: boolean, dragging: boolean, title: string) {
  if (pending) return "Mandando…";
  return dragging ? "Solte para mandar" : title;
}

export function ForgeDropZone({
  shape,
  onFiles,
  pending = false,
  title = "Arraste os arquivos para cá",
  touchTitle = "Toque para escolher arquivos",
}: ForgeDropZoneProps) {
  const [dragging, setDragging] = useState(false);

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (!pending) setDragging(true);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (!pending) onFiles([...event.dataTransfer.files]);
  }

  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    onFiles([...(input.files ?? [])]);
    input.value = "";
  }

  return (
    <label
      className={pending ? `${styles.forgeDrop} is-disabled` : styles.forgeDrop}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        type="file"
        multiple
        name={`forja-${shape}`}
        accept={FORGE_ACCEPT}
        disabled={pending}
        className="visually-hidden"
        onChange={handlePick}
      />
      <span
        className={styles.forgeDropBody}
        data-shape={shape}
        data-dragging={dragging || undefined}
      >
        <IconArrowBarToDown aria-hidden="true" />
        {pending || dragging ? (
          <b>{headline(pending, dragging, title)}</b>
        ) : (
          <b>
            <span className="pointer-coarse:hidden">{title}</span>
            <span className="hidden pointer-coarse:inline">{touchTitle}</span>
          </b>
        )}
        <small className="pointer-coarse:hidden">ou clique para escolher</small>
        {shape === "full" && (
          <small>PDF, imagem (PNG, JPEG, WebP, GIF), texto (.txt) ou markdown (.md)</small>
        )}
      </span>
    </label>
  );
}
