import { lazy, Suspense } from "react";
import { IconExternalLink } from "@tabler/icons-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useForgeText } from "@/hooks/forge/queries";
import { formatBytes, kindLabel } from "@/utils/forge/files";
import type { ForgeDocument } from "@/types/forge";
import { ZoomFrame } from "./ZoomFrame";
import styles from "@/styles/forge.module.scss";

const PdfPages = lazy(() => import("./PdfPages"));

function TextBody({ document }: { document: ForgeDocument }) {
  const text = useForgeText(document.id, document.url);
  if (text.isPending) {
    return <p className={styles.forgeStatus}>Abrindo…</p>;
  }
  if (text.isError) {
    return (
      <p className={styles.forgeStatus} role="alert">
        Não deu para baixar este texto. Tente de novo em instantes.
      </p>
    );
  }
  if (document.kind === "markdown") {
    return (
      <ZoomFrame mode="text" min={0.8} max={2.2} label={document.title}>
        {() => (
          <div className={styles.forgeMarkdown}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noreferrer">
                    {children}
                  </a>
                ),
              }}
            >
              {text.data}
            </ReactMarkdown>
          </div>
        )}
      </ZoomFrame>
    );
  }
  return (
    <ZoomFrame mode="text" min={0.8} max={2.2} label={document.title}>
      {() => <pre className={styles.forgeText}>{text.data}</pre>}
    </ZoomFrame>
  );
}

function Body({ document }: { document: ForgeDocument }) {
  if (!document.url) {
    return (
      <p className={styles.forgeStatus} role="alert">
        O arquivo deste documento não está disponível agora.
      </p>
    );
  }
  const { url } = document;
  switch (document.kind) {
    case "image":
      return (
        <ZoomFrame mode="page" max={6} label={document.title}>
          {() => <img className={styles.forgeImage} src={url} alt={document.title} />}
        </ZoomFrame>
      );
    case "pdf":
      return (
        <ZoomFrame mode="page" max={4} label={document.title}>
          {(zoom) => (
            <Suspense fallback={<p className={styles.forgeStatus}>Abrindo o PDF…</p>}>
              <PdfPages url={url} title={document.title} zoom={zoom} />
            </Suspense>
          )}
        </ZoomFrame>
      );
    default:
      return <TextBody document={document} />;
  }
}

export function ForgeReader({ document }: { document: ForgeDocument }) {
  return (
    <article className={styles.forgeReader} aria-label={document.title}>
      <header className={styles.forgeReaderHead}>
        <h2>{document.title}</h2>
        <p>
          {kindLabel(document.kind)} · {formatBytes(document.sizeBytes)}
          {document.url && (
            <>
              {" · "}
              <a href={document.url} target="_blank" rel="noreferrer">
                Abrir o arquivo
                <IconExternalLink aria-hidden="true" />
              </a>
            </>
          )}
        </p>
      </header>
      <Body document={document} />
    </article>
  );
}
