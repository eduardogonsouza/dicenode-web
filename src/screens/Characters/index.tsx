import { useState } from "react";
import { IconSearchOff, IconUserPlus, IconUsers } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { CreateAgentButton } from "./components/CreateAgentButton";
import { ImportCrisDialog } from "./components/ImportCrisDialog";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseSearch, BrowseTools } from "@/components/BrowseTools";
import { FilterPopover } from "@/components/FilterPopover";
import { ResultLine } from "@/components/ResultLine";
import { EmptyState } from "@/components/EmptyState";
import { JsonMenu } from "@/components/JsonMenu";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { FilterChips } from "@/components/FilterChips";
import { SearchField } from "@/components/SearchField";
import { useCampaignScope, useCampaigns, useScopePending } from "@/hooks/campaigns/queries";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useBrowseView } from "@/hooks/useBrowseView";
import { describeError } from "@/api/describeError";
import { plural } from "@/utils/format";
import { searchBy } from "@/utils/search";
import { useSession } from "@/utils/session/store";
import {
  AGENT_ORDERS,
  AGENT_SEARCH_KEYS,
  agentFacets,
  CLASS_FACET,
  groupByCampaign,
  sortAgents,
} from "@/utils/characters/agentBrowse";
import type { BrowseView } from "@/types/browse";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import { systemOf } from "@/utils/systems/systems";
import { AgentCards } from "./components/AgentCard";
import { splitAgents } from "@/utils/characters/agentList";
import { writeAgent } from "@/utils/transfer/agents";
import { CampaignAgentEmpty } from "@/components/CampaignAgentEmpty";
import { useCharacters } from "@/hooks/characters/queries";

const ANY_CLASS = "todos";

function NoAgents({ scope, onImport }: { scope: Campaign | null; onImport: () => void }) {
  if (scope) {
    return scope.role === "player" ? (
      <CampaignAgentEmpty campaign={scope} />
    ) : (
      <EmptyState icon={IconUsers} title="Nenhum agente nesta campanha ainda">
        Quando os jogadores criarem os agentes deles para esta campanha, as fichas aparecem aqui.
      </EmptyState>
    );
  }
  return (
    <EmptyState
      icon={IconUserPlus}
      title="Nenhum agente ainda"
      actions={
        <>
          <Link to="/fichas/nova" className={buttonClass("primary")}>
            Criar o primeiro agente
          </Link>
          <Button tone="secondary" onClick={onImport}>
            Importar do C.R.I.S.
          </Button>
        </>
      }
    >
      O assistente monta o agente a partir do catálogo de Ordem: origem, classe, atributos e
      perícias. Os agentes das campanhas em que você joga ou mestra também aparecem aqui.
    </EmptyState>
  );
}

function NothingFound({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <EmptyState
      icon={IconSearchOff}
      title={query ? `Ninguém com “${query}”` : "Ninguém com esses filtros"}
      actions={<Button onClick={onClear}>Limpar</Button>}
    >
      {query && "A busca olha o nome do agente, do jogador e a trilha."}
    </EmptyState>
  );
}

interface AgentGroupsProps {
  records: CharacterRecord[];
  view: BrowseView;
  campaigns: Campaign[];
  myId: string;
}

function AgentGroups({ records, view, campaigns, myId }: AgentGroupsProps) {
  const groups = groupByCampaign(records, campaigns);
  return groups.map((group) => (
    <section key={group.id} className="grid gap-3" aria-label={group.name}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="m-0 [font:700_var(--text-xl)/1.25_var(--font-sans)] wrap-anywhere">
          {group.name}
        </h2>
        <span className="[font:500_var(--text-md)/1.3_var(--font-sans)] text-muted">
          {plural(group.records.length, "agente", "agentes")}
        </span>
      </div>
      <AgentCards records={group.records} view={view} campaigns={campaigns} myId={myId} />
    </section>
  ));
}

export function CharactersPage() {
  const characters = useCharacters();
  const campaigns = useCampaigns();
  const scope = useCampaignScope();
  const scopePending = useScopePending();
  const myId = useSession()?.profile.id ?? "";
  const [query, setQuery] = useState("");
  const [importing, setImporting] = useState(false);
  const [view, setView] = useBrowseView("agents", "grid");
  const list = campaigns.data ?? [];
  const { mine, tables } = splitAgents(characters.data ?? [], list, myId, scope);
  const agents = [...mine, ...tables.flatMap((table) => table.records)];
  const filters = useBrowseFilters({
    all: agents,
    found: searchBy(agents, query, AGENT_SEARCH_KEYS),
    facets: agentFacets(list, myId, agents),
    orders: AGENT_ORDERS,
    defaultOrder: "editado",
  });
  const shown = sortAgents(filters.visible, filters.order);
  const classes = filters.groups.find(({ key }) => key === CLASS_FACET)?.options ?? [];
  const chosenClasses = filters.selection[CLASS_FACET] ?? [];
  const clear = () => {
    setQuery("");
    filters.clear();
  };

  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;

  const ready = characters.isSuccess;
  const importsCris = !scope || systemOf(scope.system)?.importsCris;
  const emptyOffersCreate = ready && agents.length === 0 && (!scope || scope.role === "player");

  return (
    <>
      <PageHeader
        title="Agentes"
        actions={
          <>
            {ready && (
              <JsonMenu
                importTitle="Importar agentes"
                target={{ kind: "agentes", campaignId: scope?.id ?? null }}
                taken={agents.filter(({ campaignId }) => campaignId === (scope?.id ?? null))}
                exportItems={agents.map(writeAgent)}
                exportTitle={scope?.name ?? "Agentes"}
                imageScopes={[null, ...agents.map(({ campaignId }) => campaignId)]}
              />
            )}
            {!emptyOffersCreate && (
              <CreateAgentButton
                campaignId={scope?.id ?? null}
                onImport={importsCris ? () => setImporting(true) : undefined}
              />
            )}
          </>
        }
      >
        {agents.length > 0 && (
          <BrowseTools>
            <BrowseSearch>
              <SearchField
                tone="desk"
                label="Procurar nos agentes"
                placeholder="Agente ou jogador"
                value={query}
                onChange={setQuery}
              />
              <FilterPopover
                active={filters.active - chosenClasses.length}
                results={shown.length}
                value={view}
                onChange={setView}
              >
                <BrowseFilters
                  groups={filters.groups.filter(({ key }) => key !== CLASS_FACET)}
                  selection={filters.selection}
                  order={filters.order}
                  orders={AGENT_ORDERS}
                  onOrder={filters.setOrder}
                  onToggle={filters.toggle}
                  onClear={filters.clear}
                />
              </FilterPopover>
            </BrowseSearch>
            {classes.length > 1 && (
              <FilterChips
                label="Classe"
                value={chosenClasses.length > 1 ? null : (chosenClasses[0] ?? ANY_CLASS)}
                options={[
                  { value: ANY_CLASS, label: "Todos" },
                  ...classes.map(({ value, label }) => ({ value, label })),
                ]}
                onChange={(next) => filters.choose(CLASS_FACET, next === ANY_CLASS ? null : next)}
              />
            )}
          </BrowseTools>
        )}
      </PageHeader>
      <div className="grid content-start gap-5">
        {characters.isPending && <Notice tone="status">Abrindo os agentes…</Notice>}
        {characters.isError && (
          <Notice tone="alert" onRetry={() => void characters.refetch()}>
            {describeError(characters.error)}
          </Notice>
        )}
        {ready && filters.active > chosenClasses.length && (
          <ResultLine
            count={shown.length}
            noun={["agente", "agentes"]}
            chosen={filters.chosen}
            onRemove={filters.toggle}
          />
        )}
        {ready && agents.length === 0 && (
          <NoAgents scope={scope} onImport={() => setImporting(true)} />
        )}
        {ready && agents.length > 0 && shown.length === 0 && (
          <NothingFound query={query.trim()} onClear={clear} />
        )}
        {ready && shown.length > 0 && scope && (
          <AgentCards records={shown} view={view} campaigns={list} myId={myId} />
        )}
        {ready && shown.length > 0 && !scope && (
          <AgentGroups records={shown} view={view} campaigns={list} myId={myId} />
        )}
      </div>
      <ImportCrisDialog
        open={importing}
        onOpenChange={setImporting}
        campaignId={scope?.id ?? null}
      />
    </>
  );
}
