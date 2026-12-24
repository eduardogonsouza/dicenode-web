import { IconBook2, IconDeviceTv, IconFileUpload } from "@tabler/icons-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { ConfirmDialog, Dialog, DialogActions } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { Card } from "@/components/Card";
import type { MenuOption } from "@/components/OptionsMenu";
import { inputClass } from "@/components/PaperControls";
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
import { ForgeDropZone } from "@/components/ForgeDropZone";
import { ForgeGrid } from "@/components/ForgeGrid";
import { ForgeShelf } from "@/screens/Players/components/ForgeShelf";
import { FORGE_STATUS, FORGE_EMPTY } from "@/components/forgeClasses";
import { PANEL_ERROR } from "@/components/panelClasses";

const FORGE_MANAGER = "grid gap-3";

const FORGE_PANEL = "grid gap-3.5 mt-2.5";

const FORGE_ON_SCREEN =
  "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 p-2.5 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-text bg-brand-soft border border-brand rounded-md wrap-anywhere [&>svg]:size-5 [&>svg]:text-brand-ink [&>button]:col-span-2";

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
  const [reading, setReading] = useState<string | null | false>(false);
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
    { label: "Tirar da forja", onSelect: () => setRemoving(document), danger: true },
  ];

  return {
    list,
    documents,
    actions,
    upload,
    reading,
    removing,
    renaming,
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
  children,
}: {
  manager: ForgeManagerState;
  children: ReactNode;
}) {
  const { list, documents, actions, reading, removing, renaming } = manager;

  if (list.isPending) {
    return <p className={FORGE_STATUS}>Abrindo a forja…</p>;
  }
  if (list.isError) {
    return (
      <p className={PANEL_ERROR} role="alert">
        {describeError(list.error)}
      </p>
    );
  }

  return (
    <section data-forge-manager="" className={FORGE_MANAGER} aria-label="Documentos da forja">
      {children}
      {manager.error && (
        <p className={PANEL_ERROR} role="alert">
          {manager.error}
        </p>
      )}
      {reading !== false && (
        <ForgeShelf
          documents={reading === null ? documents.filter((document) => document.shared) : documents}
          initialId={reading}
          onClose={() => manager.setReading(false)}
        />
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
        title="Tirar o documento da forja?"
        description={`“${removing?.title ?? ""}” some da forja e do celular dos jogadores. O arquivo é apagado.`}
        confirmLabel="Tirar da forja"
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

function ForgeContents({
  manager,
  highlight,
  onHighlight,
}: ScreenProps & { manager: ForgeManagerState }) {
  const { documents, upload } = manager;
  const shown = documents.find((document) => document.id === highlight);
  const screenOption = (document: ForgeDocument): MenuOption => {
    if (document.id === highlight) {
      return { label: "Parar de mostrar", onSelect: () => onHighlight(null) };
    }
    if (document.shared) {
      return { label: "Mostrar na tela", onSelect: () => onHighlight(document.id) };
    }
    return {
      label: "Liberar aos jogadores e mostrar na tela",
      onSelect: () =>
        manager.actions.update.mutate(
          { id: document.id, patch: { shared: true } },
          { onSuccess: () => onHighlight(document.id) },
        ),
    };
  };
  const drop = (files: File[]) => void upload.send(files);
  if (documents.length === 0) {
    return (
      <EmptyState
        bare
        icon={IconFileUpload}
        title="A forja está vazia"
        className={FORGE_EMPTY}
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
      {shown && (
        <div className={FORGE_ON_SCREEN} role="status">
          <IconDeviceTv aria-hidden="true" />
          <span>
            Na tela agora: <b>{shown.title}</b>
          </span>
          <Button tone="secondary" onClick={() => onHighlight(null)}>
            Parar de mostrar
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
      <ForgeDropZone shape="strip" pending={upload.pending} onFiles={drop} />
      {documents.some((document) => document.shared) && (
        <TextButton tone="ink" onClick={() => manager.setReading(null)}>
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
  return (
    <Card label="Forja" meta={count > 0 ? plural(count, "documento", "documentos") : undefined}>
      <div className={FORGE_PANEL}>
        {campaignId && <ForgeCreateButton campaignId={campaignId} newTab />}
        <ForgeManagerSection manager={manager}>
          <ForgeContents manager={manager} highlight={highlight} onHighlight={onHighlight} />
        </ForgeManagerSection>
      </div>
    </Card>
  );
}
