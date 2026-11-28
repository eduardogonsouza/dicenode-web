import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { ConfirmDialog, Dialog, DialogActions } from "@/components/Dialog";
import { homebrewData, homebrewKindOf } from "@/utils/campaigns/homebrew/homebrew";
import { agentsUsing } from "@/utils/campaigns/homebrew/inUse";
import { firstValues } from "@/utils/campaigns/homebrew/newEntry";
import { useHomebrewActions } from "@/hooks/campaigns/homebrew/queries";
import { characterKeys, useCampaignCharacters } from "@/hooks/characters/queries";
import { useDeleteWithUndo } from "@/hooks/useDeleteWithUndo";
import { deleteHomebrew } from "@/api/campaignHomebrew";
import type { CatalogEntry, HomebrewKind } from "@/types/ordem";
import { describeError } from "@/api/describeError";
import type { Campaign } from "@/types/campaigns";
import { kindsFor, type KindSpec } from "@/utils/catalog/kinds";
import { homebrewPath, type EditMode } from "@/utils/catalog/source";

const pathOfKind = (kind: string) => kindsFor(true).find((spec) => spec.kind === kind)?.path;

export function useCatalogHomebrew(campaign: Campaign | null, kind: KindSpec) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const master = campaign?.role === "master" ? campaign : null;
  const actions = useHomebrewActions(master?.id ?? "");
  const deleteLater = useDeleteWithUndo();
  const creating = useRef(false);
  const [removing, setRemoving] = useState<CatalogEntry | null>(null);
  const [blocked, setBlocked] = useState<{ name: string; agents: string[] } | null>(null);
  const agents = useCampaignCharacters(master?.id ?? null).data ?? [];
  const listKind = homebrewKindOf(kind.kind);

  const openEdit = (entry: CatalogEntry, edit: EditMode) => {
    if (!master) return;
    void navigate(homebrewPath(pathOfKind(entry.kind) ?? kind.path, master.id, entry.slug, edit));
  };

  const create = (target: HomebrewKind, from?: CatalogEntry) => {
    if (!master || creating.current) return;
    creating.current = true;
    actions.create.mutate(homebrewData(firstValues(target, from)), {
      onSuccess: (entry) => openEdit(entry, "novo"),
      onSettled: () => (creating.current = false),
    });
  };

  const askRemove = (entry: CatalogEntry) => {
    const users = agentsUsing(entry, agents);
    if (users.length > 0) setBlocked({ name: entry.name, agents: users });
    else setRemoving(entry);
  };

  const readingActions = (entry: CatalogEntry) => {
    const entryKind = homebrewKindOf(entry.kind);
    if (!master || !entryKind) return undefined;
    if (entry.campaignId === null) {
      return (
        <Button
          tone="secondary"
          disabled={actions.create.isPending}
          onClick={() => create(entryKind, entry)}
        >
          Copiar e ajustar
        </Button>
      );
    }
    if (entry.campaignId !== master.id) return undefined;
    return (
      <>
        <Button tone="primary" onClick={() => openEdit(entry, "1")}>
          Editar
        </Button>
        <Button tone="secondary" onClick={() => askRemove(entry)}>
          Apagar
        </Button>
      </>
    );
  };

  const dialogs = master && (
    <>
      <Dialog
        open={blocked !== null}
        onOpenChange={(open) => !open && setBlocked(null)}
        title={`${blocked?.name ?? ""} está em uso`}
      >
        <p>Usada por {blocked?.agents.join(", ")}. Troque nas fichas antes de apagar.</p>
        <DialogActions>
          <Button tone="primary" onClick={() => setBlocked(null)}>
            Entendi
          </Button>
        </DialogActions>
      </Dialog>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Apagar ${removing?.name ?? ""}?`}
        description="Some da campanha e das gavetas. As fichas que já pegaram continuam com o nome e o texto."
        confirmLabel="Apagar"
        onConfirm={() => {
          if (!removing) return;
          const { id, name } = removing;
          setRemoving(null);
          deleteLater({
            message: `${name} saiu da campanha.`,
            ids: [id],
            keys: [characterKeys.catalog(master.id)],
            commit: () => deleteHomebrew(master.id, id),
          });
          void navigate(`${pathname.split("/").slice(0, 3).join("/")}${search}`);
        }}
      />
    </>
  );

  return {
    master: master !== null,
    listKind: master ? listKind : null,
    creating: actions.create.isPending,
    createError: actions.create.isError ? describeError(actions.create.error) : null,
    create,
    readingActions,
    dialogs,
  };
}
