import { useState } from "react";
import { IconSearchOff, IconUserPlus, IconUsers } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { CreateAgentButton } from "./components/CreateAgentButton";
import { ImportCrisDialog } from "./components/ImportCrisDialog";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseTools } from "@/components/BrowseTools";
import { FilterPopover } from "@/components/FilterPopover";
import { ResultLine } from "@/components/ResultLine";
import { EmptyState } from "@/components/EmptyState";
import { LoadingBlocks } from "@/components/LoadingBlocks";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { useCampaignScope, useCampaigns, useScopePending } from "@/hooks/campaigns/queries";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useBrowseView } from "@/hooks/useBrowseView";
import { describeError } from "@/api/describeError";
import { searchBy } from "@/utils/search";
import { useSession } from "@/utils/session/store";
import { AGENT_ORDERS, agentFacets, sortAgents } from "@/utils/characters/agentBrowse";
import type { BrowseView } from "@/types/browse";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import { AgentCards } from "./components/AgentCard";
import { splitAgents } from "@/utils/characters/agentList";
import { CampaignAgentEmpty } from "@/components/CampaignAgentEmpty";
import { useCharacters } from "@/hooks/characters/queries";
import { BROWSE_HEADER, BROWSE_SEARCH } from "@/components/browseClasses";

const LIST_PAGE = "grid content-start gap-5";

interface AgentListProps {
  records: CharacterRecord[];
  total: number;
  scope: Campaign | null;
  view: BrowseView;
  campaignNameOf: (record: CharacterRecord) => string | undefined;
  campaigns: Campaign[];
  myId: string;
  onImport: () => void;
}

function AgentList({
  records,
  total,
  scope,
  view,
  campaignNameOf,
  campaigns,
  myId,
  onImport,
}: AgentListProps) {
  if (scope && total === 0) {
    return scope.role === "player" ? (
      <CampaignAgentEmpty campaign={scope} />
    ) : (
      <EmptyState icon={IconUsers} title="Nenhum agente nesta campanha ainda">
        Quando os jogadores criarem os agentes deles para esta campanha, as fichas aparecem aqui.
      </EmptyState>
    );
  }
  if (total === 0) {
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
  if (records.length === 0) {
    return (
      <EmptyState icon={IconSearchOff} title="Nenhum agente com essa busca ou esses filtros" />
    );
  }
  return (
    <AgentCards
      records={records}
      view={view}
      campaignNameOf={campaignNameOf}
      campaigns={campaigns}
      myId={myId}
    />
  );
}

export function CharactersPage() {
  const characters = useCharacters();
  const campaigns = useCampaigns();
  const scope = useCampaignScope();
  const scopePending = useScopePending();
  const myId = useSession()?.profile.id ?? "";
  const [query, setQuery] = useState("");
  const [importing, setImporting] = useState(false);
  const [view, setView] = useBrowseView("agents", "list");
  const list = campaigns.data ?? [];
  const { mine, tables } = splitAgents(characters.data ?? [], list, myId, scope);
  const agents = [...mine, ...tables.flatMap((table) => table.records)];
  const filters = useBrowseFilters({
    all: agents,
    found: searchBy(agents, query, ["name", (record) => record.playerName ?? ""]),
    facets: agentFacets(list, myId),
    orders: AGENT_ORDERS,
    defaultOrder: "editado",
  });
  const shown = sortAgents(filters.visible, filters.order);
  const campaignName = new Map(list.map((campaign) => [campaign.id, campaign.name]));
  const campaignNameOf = (record: CharacterRecord) =>
    record.campaignId ? campaignName.get(record.campaignId) : undefined;

  if (scopePending) return <LoadingBlocks shape="cards" label="Abrindo a campanha…" />;

  const emptyOffersCreate =
    characters.isSuccess && agents.length === 0 && (!scope || scope.role === "player");

  return (
    <>
      <PageHeader title="Agentes">
        <div className={BROWSE_HEADER}>
          {!emptyOffersCreate && (
            <CreateAgentButton
              campaignId={scope?.id ?? null}
              label={scope ? "Criar agente para a campanha" : "Criar agente"}
              onImport={() => setImporting(true)}
            />
          )}
          {agents.length > 0 && (
            <BrowseTools>
              <div className={BROWSE_SEARCH} data-browse-search="">
                <SearchField
                  tone="desk"
                  label="Procurar nos agentes"
                  placeholder="Agente ou jogador…"
                  value={query}
                  onChange={setQuery}
                />
                <FilterPopover
                  active={filters.active}
                  results={shown.length}
                  value={view}
                  onChange={setView}
                >
                  <BrowseFilters
                    groups={filters.groups}
                    selection={filters.selection}
                    order={filters.order}
                    orders={AGENT_ORDERS}
                    onOrder={filters.setOrder}
                    onToggle={filters.toggle}
                    onClear={filters.clear}
                  />
                </FilterPopover>
              </div>
            </BrowseTools>
          )}
        </div>
      </PageHeader>
      <div className={LIST_PAGE}>
        {characters.isPending && <LoadingBlocks shape="cards" label="Abrindo os agentes…" />}
        {characters.isError && (
          <Notice tone="alert" onRetry={() => void characters.refetch()}>
            {describeError(characters.error)}
          </Notice>
        )}
        {characters.isSuccess && agents.length > 0 && (
          <ResultLine
            count={shown.length}
            noun={["agente", "agentes"]}
            chosen={filters.chosen}
            onRemove={filters.toggle}
          />
        )}
        {characters.isSuccess && (
          <AgentList
            records={shown}
            total={agents.length}
            scope={scope}
            view={view}
            campaignNameOf={campaignNameOf}
            campaigns={list}
            myId={myId}
            onImport={() => setImporting(true)}
          />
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
