import { PANEL_FILE_INPUT } from "@/components/panelClasses";
import { IconArrowBarToDown } from "@tabler/icons-react";
import { useState, type ChangeEvent, type DragEvent } from "react";
import { FORGE_ACCEPT } from "@/utils/forge/files";

const FORGE_DROP =
  "relative block justify-self-stretch cursor-pointer [&:has(input:focus-visible)]:[outline:2px_solid_currentcolor] [&:has(input:focus-visible)]:[outline-offset:3px] data-pending:[cursor:progress]";

const FORGE_DROP_BODY = [
  "grid place-content-center [justify-items:center] gap-1 min-h-[200px] py-6 px-4 text-center [border:1px_dashed_currentcolor]",
  "rounded-lg [transition:background-color_var(--duration-state)_var(--ease-out)] [&_svg]:w-8 [&_svg]:h-8 [&_svg]:mb-1.5",
  "[&_svg]:pb-1 [&_b]:[font:700_var(--text-control)/1.35_var(--font-sans)]",
  "[&_small]:[font:400_var(--text-sm)/1.45_var(--font-sans)] [&_small]:[opacity:0.8] [&_small+small]:max-w-[44ch]",
  "[&_small+small]:mt-1.5 data-[shape=strip]:min-h-[120px] data-[shape=strip]:p-4 data-[shape=line]:flex",
  "data-[shape=line]:flex-wrap data-[shape=line]:items-center data-[shape=line]:justify-center",
  "data-[shape=line]:gap-[var(--space-1)_var(--space-2)] data-[shape=line]:min-h-14 data-[shape=line]:p-[var(--space-3)]",
  "data-[shape=line]:text-muted data-[shape=line]:not-data-dragging:not-hover:border-line-strong data-[shape=line]:rounded-md [&[data-shape=line]_svg]:w-4.5",
  "[&[data-shape=line]_svg]:h-4.5 [&[data-shape=line]_svg]:m-0 [&[data-shape=line]_svg]:p-0",
  "[&[data-shape=line]_b]:[font:600_var(--text-sm)/1.35_var(--font-sans)] [&[data-shape=line]_b]:text-text",
  "[&[data-shape=line]_small]:text-[length:var(--text-xs)] [&[data-shape=line][data-dragging]]:bg-brand-soft",
  "[&[data-shape=line][data-dragging]]:border-brand data-[shape=line]:hover:not-data-dragging:[background:#000000]",
  "data-[shape=line]:hover:not-data-dragging:border-muted data-dragging:border-solid",
  "not-data-[shape=line]:data-dragging:[background:color-mix(in_oklab,currentcolor_10%,transparent)]",
  "not-data-[shape=line]:not-data-dragging:hover:[background:color-mix(in_oklab,currentcolor_6%,transparent)] motion-reduce:[transition:none]",
].join(" ");

const POINTER_HINT = "pointer-coarse:hidden";
const TOUCH_TITLE = "hidden pointer-coarse:inline";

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
      data-pending={pending || undefined}
      className={FORGE_DROP}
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
        className={PANEL_FILE_INPUT}
        onChange={handlePick}
      />
      <span className={FORGE_DROP_BODY} data-shape={shape} data-dragging={dragging || undefined}>
        <IconArrowBarToDown aria-hidden="true" />
        {pending || dragging ? (
          <b>{headline(pending, dragging, title)}</b>
        ) : (
          <b>
            <span className={POINTER_HINT}>{title}</span>
            <span className={TOUCH_TITLE}>{touchTitle}</span>
          </b>
        )}
        <small className={POINTER_HINT}>ou clique para escolher</small>
        {shape === "full" && (
          <small>PDF, imagem (PNG, JPEG, WebP, GIF), texto (.txt) ou markdown (.md)</small>
        )}
      </span>
    </label>
  );
}
