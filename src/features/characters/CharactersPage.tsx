import { useState } from "react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { useCampaigns } from "@/features/campaigns/queries";
import { describeError } from "@/lib/api/describeError";
import { searchBy } from "@/lib/search";
import { AgentCards } from "./AgentCard";
import { useCharacters } from "./queries";
import styles from "./characters.module.scss";
import { useAudiences } from "@/features/shell/playStyle";

export function CharactersPage() {
  const characters = useCharacters();
  const campaigns = useCampaigns();
  const audiences = useAudiences();
  const [query, setQuery] = useState("");
  const campaignName = new Map(
    (campaigns.data ?? []).map((campaign) => [campaign.id, campaign.name]),
  );
  const records = characters.data ?? [];
  const visible = searchBy(
    records.toSorted((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    query,
    ["name", (record) => record.playerName ?? ""],
  );

  return (
    <>
      <PageHeader
        title="Agentes"
        hint={
          audiences.has("master") && (
            <>
              Personagens dos jogadores. Criatura ou NPC para a sua mesa?{" "}
              <Link to="/arquivo">Fica no Bestiário</Link>.
            </>
          )
        }
        actions={
          <Link to="/fichas/nova" className={buttonClass("plain")}>
            Novo agente
          </Link>
        }
      >
        {records.length > 0 && (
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
        {characters.data?.length === 0 && (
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
        )}
        {records.length > 0 && visible.length === 0 && (
          <Notice>Nenhuma ficha com esse nome.</Notice>
        )}
        <AgentCards
          records={visible}
          campaignNameOf={(record) =>
            record.campaignId ? campaignName.get(record.campaignId) : undefined
          }
        />
      </div>
    </>
  );
}
