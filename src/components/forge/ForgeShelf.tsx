import {
  IconArrowLeft,
  IconFileText,
  IconFileTypePdf,
  IconMarkdown,
  IconPhoto,
  IconX,
} from "@tabler/icons-react";
import { useCallback, useState } from "react";
import type { ForgeDocument, ForgeKind } from "@/types/forge";
import { formatBytes, kindLabel } from "@/utils/forge/files";
import { formatRelative } from "@/utils/format";
import { ForgeReader } from "./ForgeReader";
import styles from "@/styles/forge.module.scss";

const KIND_ICON: Record<ForgeKind, typeof IconFileText> = {
  pdf: IconFileTypePdf,
  image: IconPhoto,
  text: IconFileText,
  markdown: IconMarkdown,
};

export function KindIcon({ kind }: { kind: ForgeKind }) {
  const Icon = KIND_ICON[kind];
  return <Icon aria-hidden="true" stroke={1.6} />;
}

interface ForgeShelfProps {
  documents: readonly ForgeDocument[];
  loading?: boolean;
  failed?: boolean;
  initialId?: string | null;
  seenAt?: string | null;
  onClose: () => void;
}

/** Full-screen reading room: the forge's documents, then the one being read. */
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
    <dialog ref={open} className={styles.forgeShelf} aria-label="Forja" onClose={onClose}>
      <div className={styles.forgeShelfBar}>
        {reading ? (
          <button
            type="button"
            className={styles.forgeShelfBack}
            onClick={() => setReadingId(null)}
          >
            <IconArrowLeft aria-hidden="true" />
            Voltar à forja
          </button>
        ) : (
          <h1 className={styles.forgeShelfTitle}>Forja</h1>
        )}
        <button
          type="button"
          className={styles.forgeShelfClose}
          aria-label="Fechar a forja e voltar à mesa"
          onClick={onClose}
        >
          <IconX aria-hidden="true" />
        </button>
      </div>
      {reading ? (
        <ForgeReader key={reading.id} document={reading} />
      ) : (
        <div className={styles.forgeShelfBody}>
          <p className={styles.forgeShelfLead}>Os documentos que o mestre deixou para esta mesa.</p>
          {loading ? (
            <p className={styles.forgeStatus}>Abrindo a forja…</p>
          ) : failed ? (
            <p className={styles.forgeStatus} role="alert">
              Não deu para abrir a forja agora. Tente de novo em instantes.
            </p>
          ) : documents.length === 0 ? (
            <p className={styles.forgeStatus}>
              A forja ainda está vazia. Quando o mestre mandar um documento, ele aparece aqui.
            </p>
          ) : (
            <ul className={styles.forgeShelfList}>
              {documents.map((document) => (
                <li key={document.id}>
                  <button
                    type="button"
                    className={styles.forgeCard}
                    onClick={() => setReadingId(document.id)}
                  >
                    <span className={styles.forgeCardIcon}>
                      <KindIcon kind={document.kind} />
                    </span>
                    <span className={styles.forgeCardText}>
                      <b>{document.title}</b>
                      <small>
                        {kindLabel(document.kind)} · {formatBytes(document.sizeBytes)} ·{" "}
                        {formatRelative(document.createdAt)}
                      </small>
                    </span>
                    {since !== null && Date.parse(document.createdAt) > since && (
                      <span className={styles.forgeCardNew}>Novo</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </dialog>
  );
}
