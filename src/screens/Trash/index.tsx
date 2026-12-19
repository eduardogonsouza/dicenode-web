import { IconSearchOff, IconTrash } from "@tabler/icons-react";
import type { UseQueryResult } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { Choice } from "@/components/PaperControls";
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
import { searchBy } from "@/utils/search";
import { TRASH_DAYS, trashEntries, type TrashEntry, type TrashKind } from "@/utils/trash/entries";
import { TrashRow } from "./components/TrashRow";
import { BROWSE_SEARCH } from "@/components/browseClasses";
import { PANEL_MUTED } from "@/components/panelClasses";
const TRASH_GROUP_TITLE =
  "m-0 p-[14px_20px_8px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted max-md:px-0";
const TRASH_LIST = "m-0 p-0 list-none";
const TRASH_ERRORS = "grid gap-2.5 [&:not(:empty)]:mb-4";
const TRASH_SHEET = `rounded-lg text-text bg-surface max-md:p-0 max-md:bg-transparent max-md:border-0 max-md:shadow-none grid gap-2 p-[0_0_8px] [box-shadow:var(--shadow-md)] [&>[role=status]]:py-4.5 [&>[role=status]]:px-5 [&>:not(section,[data-trash-filter])]:py-4.5 [&>:not(section,[data-trash-filter])]:px-5`;
const TRASH_FILTER =
  "p-[16px_20px_4px] max-md:overflow-x-auto max-md:px-0 max-md:*:w-max max-md:*:flex-nowrap";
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
const PLURAL: Record<TrashKind, string> = {
  campaign: "Campanhas",
  tabletop: "Mesas",
  character: "Fichas",
};
async function restoreEntry(entry: TrashEntry) {
  if (entry.block?.reason === "campaign-trashed") {
    await restoreCampaign(entry.block.campaignId);
  }
  await RESTORE[entry.kind](entry.id);
}
function SourceError({ query, what }: { query: UseQueryResult; what: string }) {
  if (!query.isError) return null;
  return (
    <Notice tone="alert" onRetry={() => void query.refetch()}>
      Não foi possível abrir {what}. {describeError(query.error)}
    </Notice>
  );
}
function TrashGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className={TRASH_GROUP_TITLE}>{title}</h2>
      <ul className={TRASH_LIST}>{children}</ul>
    </section>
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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [now] = useState(() => Date.now());
  const restore = useAction(restoreEntry, INVALIDATES);
  const destroy = useAction((entry: TrashEntry) => DESTROY[entry.kind](entry.id), INVALIDATES);
  const all = trashEntries({
    campaigns: campaigns.data ?? [],
    tabletops: tabletops.data ?? [],
    characters: characters.data ?? [],
    activeCampaigns: active.data ?? [],
    now,
  });
  const found = searchBy(all, query, ["name", "detail"]);
  const shown = kind === "all" ? found : found.filter((entry) => entry.kind === kind);
  const soon = shown.filter((entry) => entry.soon);
  const later = shown.filter((entry) => !entry.soon);
  const loading = campaigns.isPending || tabletops.isPending || characters.isPending;
  const kindOptions = [
    {
      value: "all" as const,
      label: `Tudo ${found.length}`,
    },
    ...(Object.keys(PLURAL) as TrashKind[]).map((value) => ({
      value,
      label: `${PLURAL[value]} ${found.filter((entry) => entry.kind === value).length}`,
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
    <>
      <PageHeader
        title="Lixeira"
        hint={`Fica aqui por ${TRASH_DAYS} dias até você restaurar ou excluir de vez.`}
      >
        {all.length > 0 && (
          <div className={BROWSE_SEARCH}>
            <SearchField
              tone="desk"
              label="Buscar na lixeira"
              placeholder="Buscar na lixeira…"
              value={query}
              onChange={setQuery}
            />
          </div>
        )}
      </PageHeader>
      <div className={TRASH_ERRORS}>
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
          <a
            href={
              restoredEntry.kind === "campaign"
                ? "/campanhas/" + restoredEntry.id
                : restoredEntry.kind === "character"
                  ? "/fichas/" + restoredEntry.id
                  : "/mesa/" + restoredEntry.id
            }
          >
            Abrir agora
          </a>
          <button onClick={() => setRestoredEntry(null)}>Fechar</button>
        </div>
      )}
      <div className={TRASH_SHEET}>
        {loading && (
          <p className={PANEL_MUTED} role="status">
            Abrindo a lixeira…
          </p>
        )}
        {!loading && all.length === 0 && !restoredEntry && (
          <EmptyState icon={IconTrash} title="A lixeira está vazia." bare>
            O que você mandar para a lixeira fica aqui por {TRASH_DAYS} dias.
          </EmptyState>
        )}
        {all.length > 0 && (kind !== "all" || new Set(all.map((e) => e.kind)).size > 1) && (
          <div data-trash-filter="" className={TRASH_FILTER}>
            <Choice
              label="Mostrar na lixeira"
              value={kind}
              options={kindOptions}
              onChange={setKind}
            />
          </div>
        )}
        {all.length > 0 && shown.length === 0 && (
          <EmptyState
            icon={IconSearchOff}
            title="Nada na lixeira com essa busca."
            bare
            actions={
              <button
                className="compare-action"
                onClick={() => {
                  setKind("all");
                  setQuery("");
                }}
              >
                Ver tudo na lixeira
              </button>
            }
          />
        )}
        {soon.length > 0 && (
          <TrashGroup title="Até 7 dias para restaurar">{soon.map(row)}</TrashGroup>
        )}
        {later.length > 0 && (
          <TrashGroup title="Mais de 7 dias para restaurar">{later.map(row)}</TrashGroup>
        )}
      </div>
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
    </>
  );
}
