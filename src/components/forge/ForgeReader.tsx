import { lazy, Suspense } from "react";
import { IconExternalLink } from "@tabler/icons-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useForgeText } from "@/hooks/forge/queries";
import { formatBytes, kindLabel } from "@/utils/forge/files";
import type { ForgeDocument } from "@/types/forge";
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
    );
  }
  return <pre className={styles.forgeText}>{text.data}</pre>;
}

function Body({ document }: { document: ForgeDocument }) {
  if (!document.url) {
    return (
      <p className={styles.forgeStatus} role="alert">
        O arquivo deste documento não está disponível agora.
      </p>
    );
  }
  switch (document.kind) {
    case "image":
      return <img className={styles.forgeImage} src={document.url} alt={document.title} />;
    case "pdf":
      return (
        <Suspense fallback={<p className={styles.forgeStatus}>Abrindo o PDF…</p>}>
          <PdfPages url={document.url} title={document.title} />
        </Suspense>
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
