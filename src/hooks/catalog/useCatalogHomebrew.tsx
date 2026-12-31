import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { ConfirmDialog, Dialog, DialogActions } from "@/components/Dialog";
import { brewOf, brewsOf, homebrewPath } from "@/utils/campaigns/homebrew/brews";
import { agentsUsing } from "@/utils/campaigns/homebrew/inUse";
import { useHomebrewActions } from "@/hooks/campaigns/homebrew/queries";
import { characterKeys, useCampaignCharacters, useOrdemCatalog } from "@/hooks/characters/queries";
import { useDeleteWithUndo } from "@/hooks/useDeleteWithUndo";
import { deleteHomebrew } from "@/api/campaignHomebrew";
import type { CatalogEntry, HomebrewDraft } from "@/types/ordem";
import { describeError } from "@/api/describeError";
import type { Campaign } from "@/types/campaigns";

export function useCatalogHomebrew(campaign: Campaign | null, kind: string) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const master = campaign?.role === "master" ? campaign : null;
  const actions = useHomebrewActions(master?.id ?? "");
  const deleteLater = useDeleteWithUndo();
  const creating = useRef(false);
  const [removing, setRemoving] = useState<CatalogEntry | null>(null);
  const [blocked, setBlocked] = useState<{ name: string; agents: string[] } | null>(null);
  const agents = useCampaignCharacters(master?.id ?? null).data ?? [];
  const system = campaign?.system ?? "";
  const { classes } = useOrdemCatalog(
    master?.id ?? null,
    master !== null && brewsOf(system)?.inCatalog === true,
  ).catalog;

  const openEdit = (entry: CatalogEntry) => {
    if (master) void navigate(homebrewPath(system, entry.kind, master.id, entry.slug));
  };

  const add = (draft: HomebrewDraft) => {
    if (!master || creating.current) return;
    creating.current = true;
    actions.create.mutate(draft, {
      onSuccess: openEdit,
      onSettled: () => (creating.current = false),
    });
  };

  const create = (target: string, from?: CatalogEntry) => {
    const brew = brewOf(system, target);
    if (!brew) return;
    if (from) return add(brew.write(brew.copy(from)));
    const context = {
      resource: campaign?.resource ?? null,
      classes: classes.map(({ id, name }) => ({ value: id, label: name })),
    };
    add(brew.write({ ...brew.start({}), ...brew.begin(context), step: "0" }));
  };

  const isBlocked = (entry: CatalogEntry) => {
    const users = agentsUsing(entry, agents);
    if (users.length > 0) setBlocked({ name: entry.name, agents: users });
    return users.length > 0;
  };

  const removeNow = ({ id, name }: CatalogEntry, listPath: string) => {
    if (!master) return;
    deleteLater({
      message: `${name} saiu da campanha.`,
      ids: [id],
      keys: [characterKeys.catalog(master.id)],
      commit: () => deleteHomebrew(master.id, id),
    });
    void navigate(listPath);
  };

  const readingActions = (entry: CatalogEntry) => {
    if (!master || !brewOf(system, entry.kind)) return undefined;
    if (entry.campaignId === null) {
      return (
        <Button
          tone="secondary"
          disabled={actions.create.isPending}
          onClick={() => create(entry.kind, entry)}
        >
          Copiar e ajustar
        </Button>
      );
    }
    if (entry.campaignId !== master.id) return undefined;
    return (
      <>
        <Button tone="primary" onClick={() => openEdit(entry)}>
          Editar
        </Button>
        <Button tone="secondary" onClick={() => !isBlocked(entry) && setRemoving(entry)}>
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
          setRemoving(null);
          removeNow(removing, `${pathname.split("/").slice(0, 3).join("/")}${search}`);
        }}
      />
    </>
  );

  return {
    master: master !== null,
    listKind: master && brewOf(system, kind) ? kind : null,
    creating: actions.create.isPending,
    createError: actions.create.isError ? describeError(actions.create.error) : null,
    forgetError: actions.create.reset,
    create,
    add,
    remove: (entry: CatalogEntry, listPath: string) =>
      !isBlocked(entry) && removeNow(entry, listPath),
    readingActions,
    dialogs,
  };
}
