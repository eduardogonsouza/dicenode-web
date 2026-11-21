import { IconBook2 } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ConfirmDialog, Dialog, DialogActions } from "@/components/Dialog";
import { PaperCard } from "@/components/PaperCard";
import type { MenuOption } from "@/components/OptionsMenu";
import { inputClass } from "@/components/PaperControls";
import { TextButton } from "@/components/TextButton";
import { describeError } from "@/api/describeError";
import { forgePath } from "@/api/forge";
import { useForge, useForgeActions } from "@/hooks/forge/queries";
import { useForgeUpload } from "@/hooks/forge/useForgeUpload";
import { plural } from "@/utils/format";
import type { ForgeDocument } from "@/types/forge";
import { ForgeCreateButton } from "./ForgeCreateButton";
import { ForgeDropZone } from "./ForgeDropZone";
import { ForgeGrid } from "./ForgeGrid";
import { ForgeShelf } from "./ForgeShelf";
import styles from "@/styles/forge.module.scss";
import sheet from "@/styles/components.module.scss";

interface ForgeManagerProps {
  path: string;
  onChanged?: () => void;
  onDesk?: boolean;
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

export function ForgePanel({
  tabletopId,
  onChanged,
}: {
  tabletopId: string;
  onChanged?: () => void;
}) {
  const path = forgePath({ tabletopId });
  const count = useForge(path).data?.documents.length ?? 0;
  return (
    <PaperCard
      label="Forja"
      meta={count > 0 ? plural(count, "documento", "documentos") : undefined}
    >
      <div className={styles.forgePanel}>
        <ForgeCreateButton path={path} onChanged={onChanged} />
        <ForgeManager path={path} onChanged={onChanged} />
      </div>
    </PaperCard>
  );
}

function ForgeContents({
  documents,
  upload,
  onOpen,
  optionsOf,
}: {
  documents: readonly ForgeDocument[];
  upload: ReturnType<typeof useForgeUpload>;
  onOpen: (document: ForgeDocument) => void;
  optionsOf: (document: ForgeDocument) => MenuOption[];
}) {
  const drop = (files: File[]) => void upload.send(files);
  if (documents.length === 0) {
    return <ForgeDropZone shape="wide" pending={upload.pending} onFiles={drop} />;
  }
  return (
    <ForgeGrid
      documents={documents}
      onOpen={onOpen}
      optionsOf={optionsOf}
      trailing={<ForgeDropZone shape="tile" pending={upload.pending} onFiles={drop} />}
    />
  );
}

/** Shows, sends, renames and removes the documents of a campaign's forge. */
export function ForgeManager({ path, onChanged, onDesk = false }: ForgeManagerProps) {
  const forgeList = useForge(path);
  const actions = useForgeActions(path, onChanged);
  const upload = useForgeUpload(path, onChanged);
  const [reading, setReading] = useState<string | null | false>(false);
  const [removing, setRemoving] = useState<ForgeDocument | null>(null);
  const [renaming, setRenaming] = useState<ForgeDocument | null>(null);
  const documents = forgeList.data?.documents ?? [];
  const error =
    upload.error ?? (actions.rename.isError ? describeError(actions.rename.error) : null);

  if (forgeList.isPending) {
    return <p className={styles.forgeStatus}>Abrindo a forja…</p>;
  }
  if (forgeList.isError) {
    return (
      <p className={sheet.sheetError} role="alert">
        {describeError(forgeList.error)}
      </p>
    );
  }

  return (
    <section className={styles.forgeManager} aria-label="Documentos da forja">
      <ForgeContents
        documents={documents}
        upload={upload}
        onOpen={(document) => setReading(document.id)}
        optionsOf={(document) => [
          { label: "Renomear", onSelect: () => setRenaming(document) },
          { label: "Tirar da forja", onSelect: () => setRemoving(document), danger: true },
        ]}
      />
      {error && (
        <p className={sheet.sheetError} role="alert">
          {error}
        </p>
      )}
      {documents.length > 0 && (
        <TextButton tone={onDesk ? "manila" : "ink"} onClick={() => setReading(null)}>
          <IconBook2 aria-hidden="true" />
          Ver como os jogadores
        </TextButton>
      )}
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
    </section>
  );
}
