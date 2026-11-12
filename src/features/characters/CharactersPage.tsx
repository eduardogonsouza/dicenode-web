import { useState } from "react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { normalizeCharacter } from "@/features/character/normalize";
import { useCampaigns } from "@/features/campaigns/queries";
import { describeError } from "@/lib/api/describeError";
import { formatRelative } from "@/lib/format";
import { searchBy } from "@/lib/search";
import { useCharacters } from "./queries";
import styles from "./characters.module.scss";

export function CharactersPage() {
  const characters = useCharacters();
  const campaigns = useCampaigns();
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
        title="Fichas"
        actions={
          <Link to="/fichas/nova" className={buttonClass("plain")}>
            Nova ficha
          </Link>
        }
      >
        {records.length > 0 && (
          <SearchField
            className={styles.charactersListSearch}
            tone="desk"
            label="Procurar nas fichas"
            placeholder="Agente ou jogador…"
            value={query}
            onChange={setQuery}
          />
        )}
      </PageHeader>
      <div className={styles.charactersListPage}>
        {characters.isPending && <Notice tone="status">Abrindo as fichas…</Notice>}
        {characters.isError && (
          <Notice tone="alert" onRetry={() => void characters.refetch()}>
            {describeError(characters.error)}
          </Notice>
        )}
        {characters.data?.length === 0 && (
          <EmptyState
            title="Nenhuma ficha ainda"
            actions={
              <Link to="/fichas/nova" className={buttonClass("ink")}>
                Criar a primeira ficha
              </Link>
            }
          >
            O assistente monta o agente a partir do catálogo de Ordem: origem, classe, atributos e
            perícias. As fichas das campanhas em que você joga também aparecem aqui.
          </EmptyState>
        )}
        {records.length > 0 && visible.length === 0 && (
          <Notice>Nenhuma ficha com esse nome.</Notice>
        )}
        <ul className={styles.charactersCards}>
          {visible.map((record) => {
            const { data } = normalizeCharacter(record.data);
            const role = [data.klass?.label, data.origin?.label].filter(Boolean).join(" · ");
            return (
              <li key={record.id}>
                <Link to={`/fichas/${record.id}`} className={styles.charactersCard}>
                  <span className={styles.charactersCardNex}>
                    {data.progression.nex}
                    <small>%</small>
                  </span>
                  <span className={styles.charactersCardName}>{record.name}</span>
                  <span className={styles.charactersCardLine}>{role || "sem classe"}</span>
                  <span className={styles.charactersCardLine}>
                    {record.playerName ? `jogador: ${record.playerName}` : "sem jogador"}
                    {record.campaignId && campaignName.get(record.campaignId)
                      ? ` · ${campaignName.get(record.campaignId)}`
                      : ""}
                  </span>
                  <span className={styles.charactersCardMeta}>
                    mexida {formatRelative(record.updatedAt)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
