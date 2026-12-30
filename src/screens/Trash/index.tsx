import { IconSearchOff, IconTrash } from "@tabler/icons-react";
import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { BrowseSearch, BrowseTools } from "@/components/BrowseTools";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { FilterChips } from "@/components/FilterChips";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { deleteCampaign, deleteTabletop, restoreCampaign, restoreTabletop } from "@/api/campaigns";
import { deleteCharacter, restoreCharacter } from "@/api/characters";
import { describeError } from "@/api/describeError";
import {
  queryKeys,
  useAction,
  useCampaigns,
  useTrashedCampaigns,
  useTrashedTabletops,
} from "@/hooks/campaigns/queries";
import { characterKeys, useTrashedCharacters } from "@/hooks/characters/queries";
import { plural } from "@/utils/format";
import { searchBy } from "@/utils/search";
import { TRASH_DAYS, trashEntries, type TrashEntry, type TrashKind } from "@/utils/trash/entries";
import { TrashRow } from "./components/TrashRow";
import { PanelNote } from "@/components/PanelText";
type KindFilter = TrashKind | "all";
const INVALIDATES = [
  queryKeys.campaigns,
  queryKeys.trashedCampaigns,
  queryKeys.trashedTabletops,
  characterKeys.list,
  characterKeys.trash,
];
const RESTORE_MESSAGES = {
  conflict: "A campanha dessa mesa já tem outra mesa ativa. Mande a outra para a lixeira antes.",
  not_found: "A campanha dessa mesa está na lixeira. Restaure a campanha primeiro.",
};
const RESTORE: Record<TrashKind, (id: string) => Promise<unknown>> = {
  campaign: restoreCampaign,
  tabletop: restoreTabletop,
  character: restoreCharacter,
};
const DESTROY: Record<TrashKind, (id: string) => Promise<unknown>> = {
  campaign: (id) => deleteCampaign(id, true),
  tabletop: (id) => deleteTabletop(id, true),
  character: (id) => deleteCharacter(id, true),
};
const TRASH: Record<TrashKind, (id: string) => Promise<unknown>> = {
  campaign: (id) => deleteCampaign(id),
  tabletop: (id) => deleteTabletop(id),
  character: (id) => deleteCharacter(id),
};
const DESTROY_ORDER: readonly TrashKind[] = ["tabletop", "character", "campaign"];
const PLURAL: Record<TrashKind, string> = {
  campaign: "Campanhas",
  tabletop: "Mesas",
  character: "Agentes",
};
const ENTRIES_WITHOUT_SEARCH = 6;
async function restoreEntry(entry: TrashEntry) {
  if (entry.block?.reason === "campaign-trashed") {
    await restoreCampaign(entry.block.campaignId);
  }
  await RESTORE[entry.kind](entry.id);
}
async function trashAgain(entry: TrashEntry) {
  await TRASH[entry.kind](entry.id);
  if (entry.block?.reason === "campaign-trashed") {
    await deleteCampaign(entry.block.campaignId);
  }
}
async function destroyAll(entries: readonly TrashEntry[]) {
  const errors: Record<string, string> = {};
  for (const kind of DESTROY_ORDER) {
    for (const { id } of entries.filter((entry) => entry.kind === kind)) {
      await DESTROY[kind](id).catch((error: unknown) => {
        errors[id] = `Não foi possível excluir. ${describeError(error)}`;
      });
    }
  }
  return errors;
}
function SourceError({ query, what }: { query: UseQueryResult; what: string }) {
  if (!query.isError) return null;
  return (
    <Notice tone="alert" onRetry={() => void query.refetch()}>
      Não foi possível abrir {what}. {describeError(query.error)}
    </Notice>
  );
}
export function TrashPage() {
  const campaigns = useTrashedCampaigns();
  const tabletops = useTrashedTabletops();
  const characters = useTrashedCharacters();
  const active = useCampaigns();
  const [query, setQuery] = useState("");
  const [restoredEntry, setRestoredEntry] = useState<TrashEntry | null>(null);
  const [kind, setKind] = useState<KindFilter>("all");
  const [destroying, setDestroying] = useState<TrashEntry | null>(null);
  const [emptying, setEmptying] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [now] = useState(() => Date.now());
  const restore = useAction(restoreEntry, INVALIDATES);
  const undoRestore = useAction(trashAgain, INVALIDATES);
  const destroy = useAction((entry: TrashEntry) => DESTROY[entry.kind](entry.id), INVALIDATES);
  const empty = useAction(destroyAll, INVALIDATES);
  const all = trashEntries({
    campaigns: campaigns.data ?? [],
    tabletops: tabletops.data ?? [],
    characters: characters.data ?? [],
    activeCampaigns: active.data ?? [],
    now,
  });
  const filterable = all.length > ENTRIES_WITHOUT_SEARCH;
  const found = filterable ? searchBy(all, query, ["name", "detail"]) : all;
  const shown =
    !filterable || kind === "all" ? found : found.filter((entry) => entry.kind === kind);
  const loading = campaigns.isPending || tabletops.isPending || characters.isPending;
  const kindOptions = [
    {
      value: "all" as const,
      label: "Tudo",
      count: found.length,
    },
    ...(Object.keys(PLURAL) as TrashKind[]).map((value) => ({
      value,
      label: PLURAL[value],
      count: found.filter((entry) => entry.kind === value).length,
    })),
  ];
  const runRestore = (entry: TrashEntry) => {
    setErrors((current) =>
      Object.fromEntries(Object.entries(current).filter(([id]) => id !== entry.id)),
    );
    restore.mutate(entry, {
      onSuccess: () => setRestoredEntry(entry),
      onError: (error) =>
        setErrors((current) => ({
          ...current,
          [entry.id]: describeError(error, RESTORE_MESSAGES),
        })),
    });
  };
  const row = (entry: TrashEntry) => (
    <TrashRow
      key={`${entry.kind}:${entry.id}`}
      entry={entry}
      restoring={restore.isPending && restore.variables?.id === entry.id}
      error={errors[entry.id] ?? null}
      onRestore={() => runRestore(entry)}
      onRestoreWithCampaign={() => runRestore(entry)}
      onDestroy={() => {
        destroy.reset();
        setDestroying(entry);
      }}
    />
  );
  return (
    <div className="w-full max-w-[820px] mx-auto">
      <PageHeader
        title="Lixeira"
        hint={`Tudo fica ${TRASH_DAYS} dias aqui. O que vence antes aparece primeiro.`}
        beside
        actions={
          all.length > 0 && (
            <Button tone="danger" disabled={loading} onClick={() => setEmptying(true)}>
              Esvaziar
            </Button>
          )
        }
      >
        {filterable && (
          <BrowseTools>
            <BrowseSearch>
              <SearchField
                tone="desk"
                label="Buscar na lixeira"
                placeholder="Buscar na lixeira…"
                value={query}
                onChange={setQuery}
              />
            </BrowseSearch>
            <FilterChips
              label="Mostrar na lixeira"
              value={kind}
              options={kindOptions}
              onChange={setKind}
            />
          </BrowseTools>
        )}
      </PageHeader>
      <div className="grid gap-2.5 [&:not(:empty)]:mb-4">
        <SourceError query={campaigns} what="as campanhas da lixeira" />
        <SourceError query={tabletops} what="as mesas da lixeira" />
        <SourceError query={characters} what="as fichas da lixeira" />
      </div>
      {restoredEntry && (
        <div className="quick-choice restored" role="status">
          <b>
            {restoredEntry.name} voltou para{" "}
            {restoredEntry.kind === "character" ? "Agentes" : "Campanhas"}.
          </b>{" "}
          <Link
            to={
              restoredEntry.kind === "campaign"
                ? "/campanhas/" + restoredEntry.id
                : restoredEntry.kind === "character"
                  ? "/fichas/" + restoredEntry.id
                  : "/mesa/" + restoredEntry.id
            }
          >
            Abrir agora
          </Link>
          <button
            disabled={undoRestore.isPending}
            onClick={() =>
              undoRestore.mutate(restoredEntry, {
                onSuccess: () => setRestoredEntry(null),
                onError: (error) => toast.error(describeError(error)),
              })
            }
          >
            {undoRestore.isPending ? "Desfazendo…" : "Desfazer"}
          </button>
          <button onClick={() => setRestoredEntry(null)}>Fechar</button>
        </div>
      )}
      <div className="p-4 text-text bg-surface border border-line rounded-lg">
        {loading && <PanelNote role="status">Abrindo a lixeira…</PanelNote>}
        {!loading && all.length === 0 && !restoredEntry && (
          <EmptyState icon={IconTrash} title="A lixeira está vazia." bare>
            O que você mandar para a lixeira fica aqui por {TRASH_DAYS} dias.
          </EmptyState>
        )}
        {all.length > 0 && shown.length === 0 && (
          <EmptyState
            icon={IconSearchOff}
            title="Nada na lixeira com essa busca."
            bare
            actions={
              <Button
                onClick={() => {
                  setKind("all");
                  setQuery("");
                }}
              >
                Ver tudo na lixeira
              </Button>
            }
          />
        )}
        {shown.length > 0 && (
          <ul className="m-0 p-0 list-none" aria-label="Itens na lixeira">
            {shown.map(row)}
          </ul>
        )}
      </div>
      <ConfirmDialog
        open={emptying}
        onOpenChange={(open) => !open && !empty.isPending && setEmptying(false)}
        title={`Excluir ${plural(all.length, "item", "itens")} de vez?`}
        description="Vai tudo o que está na lixeira, não só o que a busca mostra. Isso não tem volta."
        confirmLabel="Excluir de vez"
        tone="danger"
        pending={empty.isPending}
        onConfirm={() =>
          empty.mutate(all, {
            onSuccess: (failed) => {
              setErrors(failed);
              setQuery("");
              setKind("all");
              setEmptying(false);
            },
          })
        }
      >
        <ul className="grid gap-1 max-h-[40dvh] m-0 pl-5 overflow-y-auto [font:500_var(--text-md)/1.45_var(--font-sans)] text-text">
          {all.map((entry) => (
            <li key={`${entry.kind}:${entry.id}`} className="wrap-anywhere">
              {entry.name}
            </li>
          ))}
        </ul>
      </ConfirmDialog>
      <ConfirmDialog
        open={destroying !== null}
        onOpenChange={(open) => !open && setDestroying(null)}
        title="Excluir de vez?"
        description={destroying ? `"${destroying.name}" some para sempre. Isso não tem volta.` : ""}
        confirmLabel="Excluir de vez"
        tone="danger"
        pending={destroy.isPending}
        error={destroy.isError ? describeError(destroy.error) : null}
        onConfirm={() =>
          destroying &&
          destroy.mutate(destroying, {
            onSuccess: () => setDestroying(null),
          })
        }
      />
    </div>
  );
}
