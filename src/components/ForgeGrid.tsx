import { lazy, Suspense } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { Tag } from "@/components/Tags";
import { useForgeText } from "@/hooks/forge/queries";
import { formatBytes, kindLabel } from "@/utils/forge/files";
import { formatRelative } from "@/utils/format";
import type { ForgeDocument } from "@/types/forge";
import { FORGE_MARKDOWN, FORGE_TEXT } from "@/components/forgeClasses";

const FORGE_THUMB_PAPER =
  "h-full pt-7.5 overflow-hidden text-[length:var(--text-xs)] shadow-none in-data-forge-card-thumb:pt-10";

const FORGE_THUMB_IMAGE = "block w-full h-full object-cover";

const FORGE_GRID =
  "grid [grid-template-columns:repeat(auto-fill,minmax(124px,1fr))] gap-3 m-0 p-0 list-none";

const FORGE_TILE = "relative [aspect-ratio:3/4] [box-shadow:var(--shadow-md)]";

const FORGE_TILE_OPEN =
  "absolute inset-0 block p-0 overflow-hidden text-text text-left bg-surface border-0 cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:3px]";

const FORGE_THUMB = "absolute inset-0 overflow-hidden pointer-events-none";

const FORGE_TILE_TAG =
  "absolute top-2 left-2 py-[3px] px-1.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-bg border border-solid border-line-strong";

const FORGE_TILE_DRAFT =
  "absolute top-8.5 left-2 right-2 flex [&>span]:py-[3px] [&>span]:px-1.5 [&>span]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&>span]:text-text [&>span]:bg-bg [&>span]:border-line-strong";

const FORGE_TILE_NEW =
  "absolute left-2 bottom-15.5 py-[3px] px-1.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-bg border border-solid border-line-strong";

const FORGE_TILE_NAME = [
  "absolute inset-[auto_0_0] grid gap-0.5 p-[28px_10px_10px]",
  "[background:linear-gradient(to_top,rgba(0,0,0,0.85),rgba(0,0,0,0.6)_60%,transparent)] [&_b]:overflow-hidden",
  "[&_b]:[font:800_var(--text-lg)/1.25_var(--font-sans)] [&_b]:text-ellipsis [&_b]:whitespace-nowrap",
  "[&_small]:[font:400_var(--text-micro)/1.3_var(--font-sans)] [&_small]:text-muted",
].join(" ");

const FORGE_TILE_MENU = [
  "absolute top-1.5 right-1.5 grid place-items-center w-8 h-8 p-0 text-text bg-surface border border-solid border-line",
  "rounded-lg cursor-pointer [&_svg]:w-4.5 [&_svg]:h-4.5 focus-visible:[outline:2px_solid_var(--brand)]",
  "focus-visible:[outline-offset:2px]",
].join(" ");

const PdfCover = lazy(() => import("./PdfPages").then((module) => ({ default: module.PdfCover })));

const TEXT_PREVIEW_LENGTH = 600;

function TextThumb({ document }: { document: ForgeDocument }) {
  const text = useForgeText(document.id, document.url);
  const start = text.data?.slice(0, TEXT_PREVIEW_LENGTH) ?? "";
  if (document.kind === "markdown") {
    return (
      <div className={`${FORGE_MARKDOWN} ${FORGE_THUMB_PAPER}`}>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{start}</ReactMarkdown>
      </div>
    );
  }
  return <pre className={`${FORGE_TEXT} ${FORGE_THUMB_PAPER}`}>{start}</pre>;
}

export function ForgeThumb({ document }: { document: ForgeDocument }) {
  const { url } = document;
  if (!url) {
    return null;
  }
  switch (document.kind) {
    case "image":
      return <img className={FORGE_THUMB_IMAGE} src={url} alt="" loading="lazy" />;
    case "pdf":
      return (
        <Suspense fallback={null}>
          <PdfCover url={url} />
        </Suspense>
      );
    default:
      return <TextThumb document={document} />;
  }
}

interface ForgeGridProps {
  documents: readonly ForgeDocument[];
  onOpen: (document: ForgeDocument) => void;
  optionsOf?: (document: ForgeDocument) => MenuOption[];
  isNew?: (document: ForgeDocument) => boolean;
}

export function ForgeGrid({ documents, onOpen, optionsOf, isNew }: ForgeGridProps) {
  return (
    <ul className={FORGE_GRID}>
      {documents.map((document) => {
        const fresh = isNew?.(document) ?? false;
        return (
          <li key={document.id} className={FORGE_TILE}>
            <button
              type="button"
              className={FORGE_TILE_OPEN}
              title={document.title}
              aria-label={`${document.title}, ${kindLabel(document.kind)}${fresh ? ", novo" : ""}${document.shared ? "" : ", rascunho: só você vê"}`}
              onClick={() => onOpen(document)}
            >
              <span className={FORGE_THUMB} aria-hidden="true">
                <ForgeThumb document={document} />
              </span>
              <span className={FORGE_TILE_TAG} aria-hidden="true">
                {kindLabel(document.kind)}
              </span>
              {!document.shared && (
                <span className={FORGE_TILE_DRAFT} aria-hidden="true">
                  <Tag>Rascunho</Tag>
                </span>
              )}
              {fresh && (
                <span className={FORGE_TILE_NEW} aria-hidden="true">
                  Novo
                </span>
              )}
              <span className={FORGE_TILE_NAME} aria-hidden="true">
                <b>{document.title}</b>
                <small>
                  {formatBytes(document.sizeBytes)} · {formatRelative(document.createdAt)}
                </small>
              </span>
            </button>
            {optionsOf && (
              <OptionsMenu
                label={`Opções de ${document.title}`}
                options={optionsOf(document)}
                triggerClassName={FORGE_TILE_MENU}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
