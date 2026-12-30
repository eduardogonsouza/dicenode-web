import { IconBook2, IconDeviceTv, IconFileUpload } from "@tabler/icons-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { ConfirmDialog, Dialog, DialogActions } from "@/components/Dialog";
import { Card } from "@/components/Card";
import type { MenuOption } from "@/components/OptionsMenu";
import { TextButton } from "@/components/TextButton";
import { toastUndo } from "@/components/Toaster";
import { describeError } from "@/api/describeError";
import { forgePath } from "@/api/forge";
import { useForge, useForgeActions } from "@/hooks/forge/queries";
import { useForgeUpload } from "@/hooks/forge/useForgeUpload";
import { plural } from "@/utils/format";
import { forgeEditorPath } from "@/utils/forge/templates";
import type { ForgeDocument } from "@/types/forge";
import { ForgeCreateButton } from "@/components/ForgeCreateButton";
import { FileDropZone } from "@/components/FileDropZone";
import { ForgeGrid } from "@/components/ForgeGrid";
import { ForgeShelf } from "@/screens/Players/components/ForgeShelf";
import { PanelError } from "@/components/PanelText";
import { PaperInput } from "@/components/PaperControls";
import { ForgeStatus, ForgeEmpty } from "@/components/ForgeParts";
import { ForgeViewer } from "./ForgeViewer";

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
        <PaperInput
          name="title"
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

function visibilityNotice(document: ForgeDocument, shared: boolean) {
  return shared
    ? `“${document.title}” apareceu para os jogadores.`
    : `“${document.title}” sumiu da tela dos jogadores.`;
}

export function useForgeManager(
  path: string,
  { onChanged, editInNewTab = false }: { onChanged?: () => void; editInNewTab?: boolean } = {},
) {
  const navigate = useNavigate();
  const list = useForge(path);
  const actions = useForgeActions(path, onChanged);
  const upload = useForgeUpload(path, onChanged);
  const [reading, setReading] = useState<string | null>(null);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [removing, setRemoving] = useState<ForgeDocument | null>(null);
  const [renaming, setRenaming] = useState<ForgeDocument | null>(null);
  const documents = list.data?.documents ?? [];

  const edit = (document: ForgeDocument) => {
    const target = forgeEditorPath(document.campaignId, { documentId: document.id });
    if (editInNewTab) window.open(target, "_blank", "noopener");
    else void navigate(target);
  };
  const setShared = (document: ForgeDocument, shared: boolean, onSuccess?: () => void) =>
    actions.update.mutate({ id: document.id, patch: { shared } }, { onSuccess });
  const toggleShared = (document: ForgeDocument) => {
    const shared = !document.shared;
    setShared(document, shared, () =>
      toastUndo(visibilityNotice(document, shared), () => setShared(document, !shared)),
    );
  };
  const menuOf = (document: ForgeDocument, extra: MenuOption[] = []): MenuOption[] => [
    ...(document.editable ? [{ label: "Editar", onSelect: () => edit(document) }] : []),
    ...extra,
    { label: "Renomear", onSelect: () => setRenaming(document) },
    { label: "Excluir", onSelect: () => setRemoving(document), danger: true },
  ];

  return {
    list,
    documents,
    actions,
    upload,
    reading,
    removing,
    renaming,
    shelfOpen,
    openShelf: () => setShelfOpen(true),
    closeShelf: () => setShelfOpen(false),
    edit,
    setReading,
    setRemoving,
    setRenaming,
    toggleShared,
    menuOf,
    updatingId: actions.update.isPending ? (actions.update.variables?.id ?? null) : null,
    error: upload.error ?? (actions.update.isError ? describeError(actions.update.error) : null),
  };
}

export type ForgeManagerState = ReturnType<typeof useForgeManager>;

export function ForgeManagerSection({
  manager,
  screenAction,
  children,
}: {
  manager: ForgeManagerState;
  screenAction: (document: ForgeDocument) => ReactNode;
  children: ReactNode;
}) {
  const { list, documents, actions, removing, renaming } = manager;
  const reading = documents.find(({ id }) => id === manager.reading);

  if (list.isPending) {
    return <ForgeStatus>Abrindo a forja…</ForgeStatus>;
  }
  if (list.isError) {
    return <PanelError role="alert">{describeError(list.error)}</PanelError>;
  }

  return (
    <section data-forge-manager="" className="grid gap-3" aria-label="Documentos da forja">
      {children}
      {manager.error && <PanelError role="alert">{manager.error}</PanelError>}
      {manager.shelfOpen && (
        <ForgeShelf
          documents={documents.filter((document) => document.shared)}
          onClose={manager.closeShelf}
        />
      )}
      {reading && !renaming && !removing && (
        <ForgeViewer
          document={reading}
          onClose={() => manager.setReading(null)}
          onEdit={() => manager.edit(reading)}
          onRename={() => manager.setRenaming(reading)}
          onRemove={() => manager.setRemoving(reading)}
        >
          {screenAction(reading)}
        </ForgeViewer>
      )}
      <RenameDialog
        document={renaming}
        onClose={() => manager.setRenaming(null)}
        onRename={(document, newTitle) =>
          actions.update.mutate({ id: document.id, patch: { title: newTitle } })
        }
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && manager.setRemoving(null)}
        title="Excluir o documento?"
        description={`“${removing?.title ?? ""}” some da forja e do celular dos jogadores. O arquivo é apagado.`}
        confirmLabel="Excluir"
        tone="danger"
        pending={actions.remove.isPending}
        error={actions.remove.isError ? describeError(actions.remove.error) : null}
        onConfirm={() =>
          removing &&
          actions.remove.mutate(removing.id, {
            onSuccess: () => manager.setRemoving(null),
          })
        }
      />
    </section>
  );
}

interface ScreenProps {
  highlight: string | null;
  onHighlight: (documentId: string | null) => void;
}

function useScreenOption(
  manager: ForgeManagerState,
  { highlight, onHighlight }: ScreenProps,
): (document: ForgeDocument) => MenuOption {
  return (document) => {
    if (document.id === highlight) {
      return { label: "Tirar da tela", onSelect: () => onHighlight(null) };
    }
    if (document.shared) {
      return { label: "Mostrar na tela agora", onSelect: () => onHighlight(document.id) };
    }
    return {
      label: "Revelar e mostrar na tela",
      onSelect: () =>
        manager.actions.update.mutate(
          { id: document.id, patch: { shared: true } },
          { onSuccess: () => onHighlight(document.id) },
        ),
    };
  };
}

function ForgeContents({
  manager,
  highlight,
  onHighlight,
  screenOption,
}: ScreenProps & {
  manager: ForgeManagerState;
  screenOption: (document: ForgeDocument) => MenuOption;
}) {
  const { documents, upload } = manager;
  const shown = documents.find((document) => document.id === highlight);
  const drop = (files: File[]) => void upload.send(files, { shared: false });
  if (documents.length === 0) {
    return (
      <ForgeEmpty
        bare
        icon={IconFileUpload}
        title="A forja está vazia"
        actions={<FileDropZone shape="full" pending={upload.pending} onFiles={drop} />}
      >
        Aqui ficam os papéis da campanha: mapas, cartas, pistas, fotos e regras da casa. Solte os
        arquivos abaixo: eles chegam escondidos, e os jogadores leem no celular o que você mostrar.
      </ForgeEmpty>
    );
  }
  return (
    <>
      {shown && (
        <div
          className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 p-2.5 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-text bg-brand-soft border border-brand rounded-md wrap-anywhere [&>svg]:size-5 [&>svg]:text-brand-ink [&>button]:col-span-2"
          role="status"
        >
          <IconDeviceTv aria-hidden="true" />
          <span>
            Os jogadores estão vendo <b>{shown.title}</b>
          </span>
          <Button tone="secondary" onClick={() => onHighlight(null)}>
            Tirar da tela
          </Button>
        </div>
      )}
      <ForgeGrid
        documents={documents}
        onOpen={(document) => manager.setReading(document.id)}
        optionsOf={(document) =>
          manager.menuOf(document, [
            screenOption(document),
            {
              label: document.shared ? "Esconder dos jogadores" : "Mostrar aos jogadores",
              onSelect: () => manager.toggleShared(document),
            },
          ])
        }
      />
      <FileDropZone shape="strip" pending={upload.pending} onFiles={drop} />
      {documents.some((document) => document.shared) && (
        <TextButton tone="ink" onClick={manager.openShelf}>
          <IconBook2 aria-hidden="true" />
          Ver como os jogadores
        </TextButton>
      )}
    </>
  );
}

export function ForgePanel({
  tabletopId,
  campaignId,
  onChanged,
  highlight,
  onHighlight,
}: ScreenProps & {
  tabletopId: string;
  campaignId: string | null;
  onChanged?: () => void;
}) {
  const manager = useForgeManager(forgePath({ tabletopId }), { onChanged, editInNewTab: true });
  const count = manager.documents.length;
  const screenOption = useScreenOption(manager, { highlight, onHighlight });
  const screenAction = (document: ForgeDocument) => {
    const { label, onSelect } = screenOption(document);
    const onScreen = document.id === highlight;
    return (
      <Button tone={onScreen ? "secondary" : "primary"} onClick={onSelect}>
        <IconDeviceTv aria-hidden="true" />
        {label}
      </Button>
    );
  };
  return (
    <Card label="Forja" meta={count > 0 ? plural(count, "documento", "documentos") : undefined}>
      <div className="grid gap-3.5 mt-2.5">
        {campaignId && <ForgeCreateButton campaignId={campaignId} newTab />}
        <ForgeManagerSection manager={manager} screenAction={screenAction}>
          <ForgeContents
            manager={manager}
            highlight={highlight}
            onHighlight={onHighlight}
            screenOption={screenOption}
          />
        </ForgeManagerSection>
      </div>
    </Card>
  );
}
