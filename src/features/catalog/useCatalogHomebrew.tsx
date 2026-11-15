import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { ConfirmDialog, Dialog, DialogActions } from "@/components/Dialog";
import { homebrewData, homebrewKindOf } from "@/features/campaigns/homebrew/homebrew";
import { agentsUsing } from "@/features/campaigns/homebrew/inUse";
import { firstValues } from "@/features/campaigns/homebrew/newEntry";
import { useHomebrewActions } from "@/features/campaigns/homebrew/queries";
import { useCampaignCharacters } from "@/features/characters/queries";
import type { HomebrewKind } from "@/types/homebrew";
import { describeError } from "@/lib/api/describeError";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry } from "@/types/ordem";
import { kindsFor, type KindSpec } from "./kinds";
import { homebrewPath, type EditMode } from "./source";

const pathOfKind = (kind: string) => kindsFor(true).find((spec) => spec.kind === kind)?.path;

export function useCatalogHomebrew(campaign: Campaign | null, kind: KindSpec) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const master = campaign?.role === "master" ? campaign : null;
  const actions = useHomebrewActions(master?.id ?? "");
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
          tone="outline"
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
        <Button tone="ink" onClick={() => openEdit(entry, "1")}>
          Editar
        </Button>
        <Button tone="outline" onClick={() => askRemove(entry)}>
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
          <Button tone="ink" onClick={() => setBlocked(null)}>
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
        pending={actions.remove.isPending}
        error={actions.remove.isError ? describeError(actions.remove.error) : null}
        onConfirm={() =>
          removing &&
          actions.remove.mutate(removing.id, {
            onSuccess: () => {
              setRemoving(null);
              void navigate(`/catalogo/${kind.path}${search}`);
            },
          })
        }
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
