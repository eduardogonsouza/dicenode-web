import { lazy, Suspense, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { useForgeText } from "@/hooks/forge/queries";
import { formatBytes, kindLabel } from "@/utils/forge/files";
import { formatRelative } from "@/utils/format";
import type { ForgeDocument } from "@/types/forge";
import styles from "@/styles/forge.module.scss";

const PdfCover = lazy(() => import("./PdfPages").then((module) => ({ default: module.PdfCover })));

const TEXT_PREVIEW_LENGTH = 600;

function TextThumb({ document }: { document: ForgeDocument }) {
  const text = useForgeText(document.id, document.url);
  const start = text.data?.slice(0, TEXT_PREVIEW_LENGTH) ?? "";
  if (document.kind === "markdown") {
    return (
      <div className={`${styles.forgeMarkdown} ${styles.forgeThumbPaper}`}>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{start}</ReactMarkdown>
      </div>
    );
  }
  return <pre className={`${styles.forgeText} ${styles.forgeThumbPaper}`}>{start}</pre>;
}

function Thumb({ document }: { document: ForgeDocument }) {
  const { url } = document;
  if (!url) {
    return null;
  }
  switch (document.kind) {
    case "image":
      return <img className={styles.forgeThumbImage} src={url} alt="" loading="lazy" />;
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
  trailing?: ReactNode;
}

export function ForgeGrid({ documents, onOpen, optionsOf, isNew, trailing }: ForgeGridProps) {
  return (
    <ul className={styles.forgeGrid}>
      {documents.map((document) => {
        const fresh = isNew?.(document) ?? false;
        return (
          <li key={document.id} className={styles.forgeTile}>
            <button
              type="button"
              className={styles.forgeTileOpen}
              aria-label={`${document.title}, ${kindLabel(document.kind)}${fresh ? ", novo" : ""}`}
              onClick={() => onOpen(document)}
            >
              <span className={styles.forgeThumb} aria-hidden="true">
                <Thumb document={document} />
              </span>
              <span className={styles.forgeTileTag} aria-hidden="true">
                {kindLabel(document.kind)}
              </span>
              {fresh && (
                <span className={styles.forgeTileNew} aria-hidden="true">
                  Novo
                </span>
              )}
              <span className={styles.forgeTileName} aria-hidden="true">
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
                triggerClassName={styles.forgeTileMenu}
              />
            )}
          </li>
        );
      })}
      {trailing && <li className={styles.forgeTileSlot}>{trailing}</li>}
    </ul>
  );
}
