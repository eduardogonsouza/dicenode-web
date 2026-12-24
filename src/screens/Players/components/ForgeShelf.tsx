import { IconArrowLeft, IconX } from "@tabler/icons-react";
import { useCallback, useState } from "react";
import type { ForgeDocument } from "@/types/forge";
import { ForgeGrid } from "@/components/ForgeGrid";
import { ForgeReader } from "@/components/ForgeReader";

interface ForgeShelfProps {
  documents: readonly ForgeDocument[];
  loading?: boolean;
  failed?: boolean;
  initialId?: string | null;
  seenAt?: string | null;
  onClose: () => void;
}

export function ForgeShelf({
  documents,
  loading,
  failed,
  initialId = null,
  seenAt = null,
  onClose,
}: ForgeShelfProps) {
  const [readingId, setReadingId] = useState<string | null>(initialId);
  const reading = documents.find((document) => document.id === readingId) ?? null;
  const open = useCallback((dialog: HTMLDialogElement | null) => {
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);
  const since = seenAt === null ? null : Date.parse(seenAt);

  return (
    <dialog
      ref={open}
      className="size-full max-w-none max-h-none m-0 p-0 overflow-hidden text-text bg-bg border-none overscroll-contain open:flex open:flex-col backdrop:bg-bg"
      aria-label="Forja"
      onClose={onClose}
    >
      <div className="sticky z-2 top-0 flex items-center justify-between gap-3 min-h-16 py-2.5 px-[max(16px,calc((100vw-880px)/2))] bg-bg/94 border-b border-line">
        {reading ? (
          <button
            type="button"
            className="inline-flex items-center gap-2 min-h-10 py-0 pr-3 pl-2 [font:600_var(--text-sm)/1_var(--font-sans)] text-text bg-transparent border border-line-strong rounded-md cursor-pointer [&_svg]:size-[18px] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
            onClick={() => setReadingId(null)}
          >
            <IconArrowLeft aria-hidden="true" />
            Voltar à forja
          </button>
        ) : (
          <h1 className="m-0 [font:800_var(--text-2xl)/1.1_var(--font-sans)] text-text">Forja</h1>
        )}
        <button
          type="button"
          className="grid flex-none place-items-center size-10 text-on-brand bg-brand border-none rounded-md shadow-md cursor-pointer [&_svg]:size-5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          aria-label="Fechar a forja e voltar à mesa"
          onClick={onClose}
        >
          <IconX aria-hidden="true" />
        </button>
      </div>
      {reading ? (
        <ForgeReader key={reading.id} document={reading} />
      ) : (
        <div className="grid flex-1 content-start gap-3.5 w-full max-w-[880px] min-h-0 my-0 mx-auto pt-[18px] px-4 pb-8 overflow-y-auto overscroll-contain">
          <p className="m-0 [font:400_var(--text-md)/1.6_var(--font-sans)] text-muted">
            Os documentos que o mestre deixou para esta mesa.
          </p>
          {loading ? (
            <p className="m-0 py-6 [font:400_var(--text-md)/1.6_var(--font-sans)] text-muted text-center">
              Abrindo a forja…
            </p>
          ) : failed ? (
            <p
              className="m-0 py-6 [font:400_var(--text-md)/1.6_var(--font-sans)] text-muted text-center"
              role="alert"
            >
              Não deu para abrir a forja agora. Tente de novo em instantes.
            </p>
          ) : documents.length === 0 ? (
            <p className="m-0 py-6 [font:400_var(--text-md)/1.6_var(--font-sans)] text-muted text-center">
              A forja ainda está vazia. Quando o mestre mandar um documento, ele aparece aqui.
            </p>
          ) : (
            <ForgeGrid
              documents={documents}
              onOpen={(document) => setReadingId(document.id)}
              isNew={(document) => since !== null && Date.parse(document.createdAt) > since}
            />
          )}
        </div>
      )}
    </dialog>
  );
}
