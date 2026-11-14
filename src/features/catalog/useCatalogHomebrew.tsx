import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { homebrewKindOf, homebrewValues } from "@/features/campaigns/homebrew/homebrew";
import { HomebrewPanel, type HomebrewStart } from "@/features/campaigns/homebrew/HomebrewPanel";
import { useHomebrewActions } from "@/features/campaigns/homebrew/queries";
import type { HomebrewKind } from "@/types/homebrew";
import { describeError } from "@/lib/api/describeError";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry } from "@/types/ordem";
import { kindsFor, type KindSpec } from "./kinds";

const pathOfKind = (kind: string) => kindsFor(true).find((spec) => spec.kind === kind)?.path;

export function useCatalogHomebrew(campaign: Campaign | null, kind: KindSpec) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const master = campaign?.role === "master" ? campaign : null;
  const actions = useHomebrewActions(master?.id ?? "");
  const [panel, setPanel] = useState<HomebrewStart | null>(null);
  const [removing, setRemoving] = useState<CatalogEntry | null>(null);
  const [adding, setAdding] = useState(false);
  const listKind = homebrewKindOf(kind.kind);
  const canCreate = master !== null && listKind !== null;

  const openEntry = (entry: CatalogEntry) => {
    void navigate(`/catalogo/${pathOfKind(entry.kind) ?? kind.path}/${entry.slug}${search}`);
  };

  const startNamed = (name: string) => {
    setAdding(false);
    if (listKind) setPanel({ kind: listKind, values: { name } });
  };

  const readingActions = (entry: CatalogEntry) => {
    const entryKind = homebrewKindOf(entry.kind);
    if (!master || !entryKind) return undefined;
    if (entry.campaignId === null) {
      return entryKind === "item" ? undefined : (
        <Button
          tone="outline"
          onClick={() => setPanel({ kind: entryKind, values: homebrewValues(entry) })}
        >
          Copiar e ajustar
        </Button>
      );
    }
    if (entry.campaignId !== master.id) return undefined;
    return (
      <>
        <Button
          tone="ink"
          onClick={() => setPanel({ kind: entryKind, values: homebrewValues(entry), entry })}
        >
          Editar
        </Button>
        <Button tone="outline" onClick={() => setRemoving(entry)}>
          Apagar
        </Button>
      </>
    );
  };

  const dialogs = master && (
    <>
      <HomebrewPanel
        campaignId={master.id}
        start={panel}
        onClose={() => setPanel(null)}
        onSaved={openEntry}
      />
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
    canCreate,
    adding,
    startAdding: () => setAdding(true),
    stopAdding: () => setAdding(false),
    startNamed,
    openKind: (start: HomebrewKind) => setPanel({ kind: start }),
    readingActions,
    dialogs,
  };
}
