import { lazy, Suspense } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { Tag } from "@/components/Tags";
import { useForgeText } from "@/hooks/forge/queries";
import { formatBytes, kindLabel } from "@/utils/forge/files";
import { formatRelative } from "@/utils/format";
import type { ForgeDocument } from "@/types/forge";
import { ForgeMarkdown, ForgeText } from "@/components/ForgeParts";

const PdfCover = lazy(() => import("./PdfPages").then((module) => ({ default: module.PdfCover })));

const TEXT_PREVIEW_LENGTH = 600;

function TextThumb({ document }: { document: ForgeDocument }) {
  const text = useForgeText(document.id, document.url);
  const start = text.data?.slice(0, TEXT_PREVIEW_LENGTH) ?? "";
  if (document.kind === "markdown") {
    return (
      <ForgeMarkdown
        className={`h-full pt-7.5 overflow-hidden text-[length:var(--text-xs)] shadow-none in-data-forge-card-thumb:pt-10`}
      >
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{start}</ReactMarkdown>
      </ForgeMarkdown>
    );
  }
  return (
    <ForgeText
      className={`h-full pt-7.5 overflow-hidden text-[length:var(--text-xs)] shadow-none in-data-forge-card-thumb:pt-10`}
    >
      {start}
    </ForgeText>
  );
}

export function ForgeThumb({ document }: { document: ForgeDocument }) {
  const { url } = document;
  if (!url) {
    return null;
  }
  switch (document.kind) {
    case "image":
      return <img className="block w-full h-full object-cover" src={url} alt="" loading="lazy" />;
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
    <ul className="grid [grid-template-columns:repeat(auto-fill,minmax(124px,1fr))] gap-3 m-0 p-0 list-none">
      {documents.map((document) => {
        const fresh = isNew?.(document) ?? false;
        return (
          <li
            key={document.id}
            className="relative [aspect-ratio:3/4] [box-shadow:var(--shadow-md)]"
          >
            <button
              type="button"
              className="absolute inset-0 block p-0 overflow-hidden text-text text-left bg-surface border-0 cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:3px]"
              title={document.title}
              aria-label={`${document.title}, ${kindLabel(document.kind)}${fresh ? ", novo" : ""}${document.shared ? "" : ", guardado: só você vê"}`}
              onClick={() => onOpen(document)}
            >
              <span
                className="absolute inset-0 overflow-hidden pointer-events-none"
                aria-hidden="true"
              >
                <ForgeThumb document={document} />
              </span>
              <span
                className="absolute top-2 left-2 py-[3px] px-1.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-bg border border-solid border-line-strong"
                aria-hidden="true"
              >
                {kindLabel(document.kind)}
              </span>
              {!document.shared && (
                <span
                  className="absolute top-8.5 left-2 right-2 flex [&>span]:py-[3px] [&>span]:px-1.5 [&>span]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&>span]:text-text [&>span]:bg-bg [&>span]:border-line-strong"
                  aria-hidden="true"
                >
                  <Tag>Guardado</Tag>
                </span>
              )}
              {fresh && (
                <span
                  className="absolute left-2 bottom-15.5 py-[3px] px-1.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-bg border border-solid border-line-strong"
                  aria-hidden="true"
                >
                  Novo
                </span>
              )}
              <span
                className="absolute inset-[auto_0_0] grid gap-0.5 p-[28px_10px_10px] [background:linear-gradient(to_top,rgba(0,0,0,0.85),rgba(0,0,0,0.6)_60%,transparent)] [&_b]:overflow-hidden [&_b]:[font:800_var(--text-lg)/1.25_var(--font-sans)] [&_b]:text-ellipsis [&_b]:whitespace-nowrap [&_small]:[font:400_var(--text-micro)/1.3_var(--font-sans)] [&_small]:text-muted"
                aria-hidden="true"
              >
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
                triggerClassName="absolute top-1.5 right-1.5 grid place-items-center w-8 h-8 p-0 text-text bg-surface border border-solid border-line rounded-lg cursor-pointer [&_svg]:w-4.5 [&_svg]:h-4.5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]"
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
