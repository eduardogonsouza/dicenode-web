import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { PageTabs } from "@/components/PageTabs";
import { SearchField } from "@/components/SearchField";
import { useCampaignScope, useCampaigns, useScopePending } from "@/features/campaigns/queries";
import { withCampaign } from "@/features/campaigns/scope";
import { useAudiences } from "@/features/shell/playStyle";
import { describeError } from "@/lib/api/describeError";
import { searchBy } from "@/lib/search";
import { useSession } from "@/lib/session/store";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import { AgentCards } from "./AgentCard";
import { AGENT_TAB_PARAM, showsTablesTab, splitAgents, TABLES_TAB } from "./agentTabs";
import { CampaignAgentEmpty } from "./CampaignAgentEmpty";
import { useCharacters } from "./queries";
import styles from "./characters.module.scss";

function newest(records: readonly CharacterRecord[]) {
  return records.toSorted((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

function ScopeLine({ scope }: { scope: Campaign }) {
  return (
    <>
      de <b>{scope.name}</b> · <Link to="/fichas">ver todos</Link>
    </>
  );
}

function MasterHint() {
  return (
    <>
      Personagens dos jogadores. Criatura ou NPC para a sua mesa?{" "}
      <Link to="/arquivo">Fica no Bestiário</Link>.
    </>
  );
}

interface MineProps {
  records: CharacterRecord[];
  total: number;
  scope: Campaign | null;
  campaignNameOf: (record: CharacterRecord) => string | undefined;
}

function Mine({ records, total, scope, campaignNameOf }: MineProps) {
  if (scope && total === 0) {
    return scope.role === "player" ? (
      <CampaignAgentEmpty campaign={scope} />
    ) : (
      <Notice>Nenhum agente seu nesta campanha.</Notice>
    );
  }
  if (total === 0) {
    return (
      <EmptyState
        title="Nenhum agente ainda"
        actions={
          <Link to="/fichas/nova" className={buttonClass("ink")}>
            Criar o primeiro agente
          </Link>
        }
      >
        O assistente monta o agente a partir do catálogo de Ordem: origem, classe, atributos e
        perícias. Os agentes das campanhas em que você joga também aparecem aqui.
      </EmptyState>
    );
  }
  return (
    <>
      {records.length === 0 && <Notice>Nenhuma ficha com esse nome.</Notice>}
      <AgentCards records={records} campaignNameOf={campaignNameOf} />
    </>
  );
}

interface TablesProps {
  tables: ReturnType<typeof splitAgents>["tables"];
  searching: boolean;
}

function Tables({ tables, searching }: TablesProps) {
  if (tables.length === 0) {
    return (
      <Notice>
        {searching
          ? "Nenhuma ficha com esse nome."
          : "Nenhum agente de jogador nas suas mesas ainda."}
      </Notice>
    );
  }
  return tables.map(({ campaign, records }) => (
    <section key={campaign.id} className={styles.charactersTable} aria-label={campaign.name}>
      <h2 className={styles.charactersTableName}>{campaign.name}</h2>
      <AgentCards records={records} />
    </section>
  ));
}

export function CharactersPage() {
  const characters = useCharacters();
  const campaigns = useCampaigns();
  const scope = useCampaignScope();
  const scopePending = useScopePending();
  const audiences = useAudiences();
  const myId = useSession()?.profile.id ?? "";
  const [params] = useSearchParams();
  const [query, setQuery] = useState("");
  const list = campaigns.data ?? [];
  const tablesTab = showsTablesTab(list, scope);
  const onTables = tablesTab && params.get(AGENT_TAB_PARAM) === TABLES_TAB;
  const { mine, tables } = splitAgents(characters.data ?? [], list, myId, scope);
  const campaignName = new Map(list.map((campaign) => [campaign.id, campaign.name]));
  const search = (records: CharacterRecord[]) =>
    searchBy(newest(records), query, ["name", (record) => record.playerName ?? ""]);
  const scoped = (path: string) => withCampaign(path, scope?.id ?? null);
  const foundTables = tables
    .map((table) => ({ ...table, records: search(table.records) }))
    .filter((table) => table.records.length > 0);

  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;

  const emptyOffersCreate =
    characters.isSuccess && !onTables && mine.length === 0 && (!scope || scope.role === "player");

  return (
    <>
      <PageHeader
        title="Agentes"
        hint={scope ? <ScopeLine scope={scope} /> : audiences.has("master") && <MasterHint />}
        actions={
          !emptyOffersCreate && (
            <Link to={scoped("/fichas/nova")} className={buttonClass("ink")}>
              <IconPlus aria-hidden="true" />
              Criar agente
            </Link>
          )
        }
      >
        {tablesTab && (
          <PageTabs
            label="De quem"
            tabs={[
              { to: scoped("/fichas"), label: "Meus agentes", current: !onTables },
              {
                to: withCampaign(`/fichas?${AGENT_TAB_PARAM}=${TABLES_TAB}`, scope?.id ?? null),
                label: "Das minhas mesas",
                current: onTables,
              },
            ]}
          />
        )}
        {(characters.data?.length ?? 0) > 0 && (
          <SearchField
            className={styles.charactersListSearch}
            tone="desk"
            label="Procurar nos agentes"
            placeholder="Agente ou jogador…"
            value={query}
            onChange={setQuery}
          />
        )}
      </PageHeader>
      <div className={styles.charactersListPage}>
        {characters.isPending && <Notice tone="status">Abrindo os agentes…</Notice>}
        {characters.isError && (
          <Notice tone="alert" onRetry={() => void characters.refetch()}>
            {describeError(characters.error)}
          </Notice>
        )}
        {characters.isSuccess &&
          (onTables ? (
            <Tables tables={foundTables} searching={tables.length > 0} />
          ) : (
            <Mine
              records={search(mine)}
              total={mine.length}
              scope={scope}
              campaignNameOf={(record) =>
                record.campaignId ? campaignName.get(record.campaignId) : undefined
              }
            />
          ))}
      </div>
    </>
  );
}
