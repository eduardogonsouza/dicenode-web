import { IconBook2, IconFileUpload, IconSearchOff } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { ConfirmDialog, Dialog, DialogActions } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { PaperCard } from "@/components/PaperCard";
import type { MenuOption } from "@/components/OptionsMenu";
import { inputClass } from "@/components/PaperControls";
import { TextButton } from "@/components/TextButton";
import { describeError } from "@/api/describeError";
import { forgePath } from "@/api/forge";
import { useForge, useForgeActions } from "@/hooks/forge/queries";
import { useForgeUpload } from "@/hooks/forge/useForgeUpload";
import { plural } from "@/utils/format";
import { forgeEditorPath } from "@/utils/forge/templates";
import type { ForgeDocument } from "@/types/forge";
import { ForgeCreateButton } from "@/components/ForgeCreateButton";
import { ForgeDropZone } from "@/components/ForgeDropZone";
import { ForgeGrid } from "@/components/ForgeGrid";
import { ForgeShelf } from "@/screens/Players/components/ForgeShelf";
import styles from "@/styles/forge.module.scss";
import sheet from "@/styles/components.module.scss";

interface ForgeManagerProps {
  path: string;
  onChanged?: () => void;
  visible?: readonly ForgeDocument[];
  editInNewTab?: boolean;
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
          <Button tone="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button tone="primary" type="submit">
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export function ForgePanel({
  tabletopId,
  campaignId,
  onChanged,
}: {
  tabletopId: string;
  campaignId: string | null;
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
        {campaignId && <ForgeCreateButton campaignId={campaignId} newTab />}
        <ForgeManager path={path} onChanged={onChanged} editInNewTab />
      </div>
    </PaperCard>
  );
}

function ForgeContents({
  documents,
  visible,
  upload,
  onOpen,
  optionsOf,
}: {
  documents: readonly ForgeDocument[];
  visible: readonly ForgeDocument[];
  upload: ReturnType<typeof useForgeUpload>;
  onOpen: (document: ForgeDocument) => void;
  optionsOf: (document: ForgeDocument) => MenuOption[];
}) {
  const drop = (files: File[]) => void upload.send(files);
  if (documents.length === 0) {
    return (
      <EmptyState
        bare
        icon={IconFileUpload}
        title="A forja está vazia"
        className={styles.forgeEmpty}
        actions={<ForgeDropZone shape="full" pending={upload.pending} onFiles={drop} />}
      >
        Aqui ficam os papéis da campanha: mapas, cartas, pistas, fotos e regras da casa. Os
        jogadores leem tudo no celular, pelo botão da forja na tela dos jogadores. Solte os arquivos
        abaixo.
      </EmptyState>
    );
  }
  return (
    <>
      {visible.length > 0 ? (
        <ForgeGrid documents={visible} onOpen={onOpen} optionsOf={optionsOf} />
      ) : (
        <EmptyState bare icon={IconSearchOff} title="Nenhum documento encontrado">
          Tente outra palavra ou tire os filtros.
        </EmptyState>
      )}
      <ForgeDropZone shape="strip" pending={upload.pending} onFiles={drop} />
    </>
  );
}

export function ForgeManager({
  path,
  onChanged,
  visible,
  editInNewTab = false,
}: ForgeManagerProps) {
  const navigate = useNavigate();
  const forgeList = useForge(path);
  const actions = useForgeActions(path, onChanged);
  const upload = useForgeUpload(path, onChanged);
  const [reading, setReading] = useState<string | null | false>(false);
  const [removing, setRemoving] = useState<ForgeDocument | null>(null);
  const [renaming, setRenaming] = useState<ForgeDocument | null>(null);
  const documents = forgeList.data?.documents ?? [];
  const sharedDocuments = documents.filter((document) => document.shared);
  const edit = (document: ForgeDocument) => {
    const target = forgeEditorPath(document.campaignId, { documentId: document.id });
    if (editInNewTab) window.open(target, "_blank", "noopener");
    else void navigate(target);
  };
  const optionsOf = (document: ForgeDocument): MenuOption[] => [
    ...(document.editable ? [{ label: "Editar", onSelect: () => edit(document) }] : []),
    {
      label: document.shared ? "Esconder dos jogadores" : "Mostrar aos jogadores",
      onSelect: () =>
        actions.update.mutate({ id: document.id, patch: { shared: !document.shared } }),
    },
    { label: "Renomear", onSelect: () => setRenaming(document) },
    { label: "Tirar da forja", onSelect: () => setRemoving(document), danger: true },
  ];
  const error =
    upload.error ?? (actions.update.isError ? describeError(actions.update.error) : null);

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
        visible={visible ?? documents}
        upload={upload}
        onOpen={(document) => setReading(document.id)}
        optionsOf={optionsOf}
      />
      {error && (
        <p className={sheet.sheetError} role="alert">
          {error}
        </p>
      )}
      {sharedDocuments.length > 0 && (
        <TextButton tone="ink" onClick={() => setReading(null)}>
          <IconBook2 aria-hidden="true" />
          Ver como os jogadores
        </TextButton>
      )}
      {reading !== false && (
        <ForgeShelf
          documents={reading === null ? sharedDocuments : documents}
          initialId={reading}
          onClose={() => setReading(false)}
        />
      )}
      <RenameDialog
        document={renaming}
        onClose={() => setRenaming(null)}
        onRename={(document, newTitle) =>
          actions.update.mutate({ id: document.id, patch: { title: newTitle } })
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
