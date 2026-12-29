import { lazy, Suspense } from "react";
import { IconExternalLink } from "@tabler/icons-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useForgeText } from "@/hooks/forge/queries";
import { formatBytes, kindLabel } from "@/utils/forge/files";
import type { ForgeDocument } from "@/types/forge";
import { ZoomFrame } from "./ZoomFrame";
import { ForgeMarkdown, ForgeText, ForgeStatus } from "@/components/ForgeParts";

const PdfPages = lazy(() => import("./PdfPages"));

function TextBody({ document }: { document: ForgeDocument }) {
  const text = useForgeText(document.id, document.url);
  if (text.isPending) {
    return <ForgeStatus>Abrindo…</ForgeStatus>;
  }
  if (text.isError) {
    return (
      <ForgeStatus role="alert">
        Não deu para baixar este texto. Tente de novo em instantes.
      </ForgeStatus>
    );
  }
  if (document.kind === "markdown") {
    return (
      <ZoomFrame mode="text" min={0.8} max={2.2} label={document.title}>
        {() => (
          <ForgeMarkdown>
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
          </ForgeMarkdown>
        )}
      </ZoomFrame>
    );
  }
  return (
    <ZoomFrame mode="text" min={0.8} max={2.2} label={document.title}>
      {() => <ForgeText>{text.data}</ForgeText>}
    </ZoomFrame>
  );
}

export function ForgeBody({ document }: { document: ForgeDocument }) {
  if (!document.url) {
    return (
      <ForgeStatus role="alert">O arquivo deste documento não está disponível agora.</ForgeStatus>
    );
  }
  const { url } = document;
  switch (document.kind) {
    case "image":
      return (
        <ZoomFrame mode="page" max={6} label={document.title}>
          {() => (
            <img
              className="block w-full h-auto bg-bg [box-shadow:var(--shadow-md)]"
              src={url}
              alt={document.title}
            />
          )}
        </ZoomFrame>
      );
    case "pdf":
      return (
        <ZoomFrame mode="page" max={4} label={document.title}>
          {(zoom) => (
            <Suspense fallback={<ForgeStatus>Abrindo o PDF…</ForgeStatus>}>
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
    <article
      className="flex flex-1 flex-col gap-2.5 w-full max-w-[980px] min-h-0 my-0 mx-auto p-[14px_16px_0]"
      aria-label={document.title}
    >
      <header className="grid gap-1 [&_h2]:m-0 [&_h2]:[font:800_var(--text-nav-title-sm)/1.2_var(--font-sans)] [&_h2]:text-text [&_h2]:wrap-anywhere [&_p]:m-0 [&_p]:[font:400_var(--text-sm)/1.5_var(--font-sans)] [&_p]:text-muted [&_a]:inline-flex [&_a]:items-center [&_a]:gap-1 [&_a]:text-text [&_a_svg]:w-3.5 [&_a_svg]:h-3.5">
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
      <ForgeBody document={document} />
    </article>
  );
}
