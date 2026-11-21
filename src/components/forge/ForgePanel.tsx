import { IconBook2, IconUpload } from "@tabler/icons-react";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ConfirmDialog, Dialog, DialogActions } from "@/components/Dialog";
import { PaperCard } from "@/components/PaperCard";
import { inputClass } from "@/components/PaperControls";
import { TextButton } from "@/components/TextButton";
import { describeError } from "@/api/describeError";
import { forgePath } from "@/api/forge";
import { useForge, useForgeActions } from "@/hooks/forge/queries";
import { FORGE_ACCEPT, looksSupported } from "@/utils/forge/files";
import { plural } from "@/utils/format";
import type { ForgeDocument } from "@/types/forge";
import { ForgeGrid } from "./ForgeGrid";
import { ForgeShelf } from "./ForgeShelf";
import styles from "@/styles/tabletop.module.scss";
import forge from "@/styles/forge.module.scss";
import sheet from "@/styles/components.module.scss";

const UPLOAD_ERRORS = {
  unsupported_file: "Esse formato não entra na forja. Use PDF, imagem, .txt ou .md.",
  payload_too_large: "Esse arquivo passa do limite de tamanho.",
  conflict: "A forja ou o armazenamento da conta está cheio.",
  forbidden: "Só o mestre manda documentos para a forja.",
};

interface ForgePanelProps {
  tabletopId: string;
  onChanged?: () => void;
}

interface ForgeManagerProps {
  path: string;
  intro: string;
  onChanged?: () => void;
}

function RenameDialog({
  document,
  onClose,
  onRename,
}: {
  document: ForgeDocument | null;
  onClose: () => void;
  onRename: (document: ForgeDocument, title: string) => void;
}) {
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("title");
    const title = field instanceof HTMLInputElement ? field.value.trim() : "";
    if (document && title && title !== document.title) {
      onRename(document, title);
    }
    onClose();
  };

  return (
    <Dialog
      open={document !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Renomear documento"
    >
      <form onSubmit={save}>
        <input
          name="title"
          className={inputClass}
          aria-label="Novo nome"
          key={document?.id}
          defaultValue={document?.title}
          maxLength={160}
        />
        <DialogActions>
          <Button tone="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button tone="ink" type="submit">
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export function ForgePanel({ tabletopId, onChanged }: ForgePanelProps) {
  return (
    <ForgeManager
      path={forgePath({ tabletopId })}
      intro="Documentos da campanha para os jogadores lerem no celular, pelo cubo da tela dos jogadores. São os mesmos da Forja no menu da campanha."
      onChanged={onChanged}
    />
  );
}

/** Send, rename and remove the documents of a campaign's forge. */
export function ForgeManager({ path, intro, onChanged }: ForgeManagerProps) {
  const [dropping, setDropping] = useState(false);
  const forgeList = useForge(path);
  const actions = useForgeActions(path, onChanged);
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [reading, setReading] = useState<string | null | false>(false);
  const [removing, setRemoving] = useState<ForgeDocument | null>(null);
  const [renaming, setRenaming] = useState<ForgeDocument | null>(null);
  const documents = forgeList.data?.documents ?? [];

  const send = (files: FileList | null) => {
    const list = [...(files ?? [])];
    if (list.length === 0) {
      return;
    }
    const refused = list.filter((file) => !looksSupported(file));
    setLocalError(
      refused.length > 0
        ? `${refused.map((file) => file.name).join(", ")}: ${UPLOAD_ERRORS.unsupported_file}`
        : null,
    );
    const accepted = list.filter(looksSupported);
    const named = accepted.length === 1 ? title : "";
    void accepted
      .reduce(
        (previous, file) =>
          previous.then(() =>
            actions.upload.mutateAsync({ file, title: named }).then(
              () => undefined,
              () => undefined,
            ),
          ),
        Promise.resolve(),
      )
      .then(() => setTitle(""));
  };

  const error =
    localError ??
    (actions.upload.isError ? describeError(actions.upload.error, UPLOAD_ERRORS) : null);

  return (
    <PaperCard
      label="Forja"
      meta={documents.length > 0 ? plural(documents.length, "documento", "documentos") : undefined}
    >
      <div className={styles.panelBody}>
        <p className={sheet.sheetMuted}>{intro}</p>
        <section
          className={`${styles.panelSection} ${forge.forgeDrop}`}
          aria-label="Mandar documento"
          data-dropping={dropping || undefined}
          onDragOver={(event) => {
            if (event.dataTransfer.types.includes("Files")) {
              event.preventDefault();
              setDropping(true);
            }
          }}
          onDragLeave={() => setDropping(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDropping(false);
            send(event.dataTransfer.files);
          }}
        >
          <h3 className={styles.panelSectionTitle}>Mandar documento</h3>
          <input
            className={inputClass}
            aria-label="Título do documento (opcional)"
            placeholder="Título (opcional)"
            value={title}
            maxLength={160}
            onChange={(event) => setTitle(event.currentTarget.value)}
          />
          <TextButton onClick={() => fileRef.current?.click()} disabled={actions.upload.isPending}>
            <IconUpload aria-hidden="true" />
            {actions.upload.isPending ? "Mandando…" : "Escolher arquivo"}
          </TextButton>
          <p className={forge.forgeDropHint}>ou solte os arquivos aqui</p>
          <p className={sheet.sheetMuted}>
            PDF, imagem (PNG, JPEG, WebP, GIF), texto (.txt) ou markdown (.md).
          </p>
          {error && (
            <p className={sheet.sheetError} role="alert">
              {error}
            </p>
          )}
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={FORGE_ACCEPT}
            className={styles.panelFile}
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              send(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
        </section>
        <section className={styles.panelSection} aria-label="Na forja">
          <h3 className={styles.panelSectionTitle}>Na forja</h3>
          {forgeList.isPending ? (
            <p className={sheet.sheetMuted}>Abrindo a forja…</p>
          ) : forgeList.isError ? (
            <p className={sheet.sheetError} role="alert">
              {describeError(forgeList.error)}
            </p>
          ) : documents.length === 0 ? (
            <p className={sheet.sheetMuted}>
              Nada por aqui ainda. Mapas, cartas, pistas, regras da casa.
            </p>
          ) : (
            <ForgeGrid
              documents={documents}
              onOpen={(document) => setReading(document.id)}
              optionsOf={(document) => [
                { label: "Renomear", onSelect: () => setRenaming(document) },
                { label: "Tirar da forja", onSelect: () => setRemoving(document), danger: true },
              ]}
            />
          )}
          {documents.length > 0 && (
            <TextButton onClick={() => setReading(null)}>
              <IconBook2 aria-hidden="true" />
              Ver como os jogadores
            </TextButton>
          )}
          {actions.rename.isError && (
            <p className={sheet.sheetError} role="alert">
              {describeError(actions.rename.error)}
            </p>
          )}
        </section>
      </div>
      {reading !== false && (
        <ForgeShelf documents={documents} initialId={reading} onClose={() => setReading(false)} />
      )}
      <RenameDialog
        document={renaming}
        onClose={() => setRenaming(null)}
        onRename={(document, newTitle) =>
          actions.rename.mutate({ id: document.id, title: newTitle })
        }
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Tirar o documento da forja?"
        description={`“${removing?.title ?? ""}” some da forja e do celular dos jogadores. O arquivo é apagado.`}
        confirmLabel="Tirar da forja"
        pending={actions.remove.isPending}
        error={actions.remove.isError ? describeError(actions.remove.error) : null}
        onConfirm={() =>
          removing &&
          actions.remove.mutate(removing.id, {
            onSuccess: () => setRemoving(null),
          })
        }
      />
    </PaperCard>
  );
}
