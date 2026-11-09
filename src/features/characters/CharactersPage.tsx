import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { normalizeCharacter } from "@/features/character/normalize";
import { useCampaigns } from "@/features/campaigns/queries";
import { describeError } from "@/lib/api/describeError";
import { formatRelative } from "@/lib/format";
import { useCharacters } from "./queries";
import styles from "./Characters.module.css";

export function CharactersPage() {
  const characters = useCharacters();
  const campaigns = useCampaigns();
  const campaignName = new Map(
    (campaigns.data ?? []).map((campaign) => [campaign.id, campaign.name]),
  );

  return (
    <div className={styles.listPage}>
      <header className={styles.listHead}>
        <h1 className={styles.title}>Fichas</h1>
        <Link to="/fichas/nova" className={buttonClass("plain")}>
          Nova ficha
        </Link>
      </header>
      {characters.isPending && <p className={styles.notice}>Abrindo as fichas…</p>}
      {characters.isError && (
        <div className={styles.notice} role="alert">
          <p>{describeError(characters.error)}</p>
          <Button onClick={() => void characters.refetch()}>Tentar de novo</Button>
        </div>
      )}
      {characters.data?.length === 0 && (
        <div className={styles.empty}>
          <h2>Nenhuma ficha ainda.</h2>
          <p>
            O wizard monta o agente a partir do catálogo de Ordem: origem, classe, atributos e
            perícias. As fichas das campanhas em que você joga também aparecem aqui.
          </p>
          <Link to="/fichas/nova" className={buttonClass("ink")}>
            Criar a primeira ficha
          </Link>
        </div>
      )}
      <ul className={styles.cards}>
        {characters.data?.map((record) => {
          const { data } = normalizeCharacter(record.data);
          const role = [data.klass?.label, data.origin?.label].filter(Boolean).join(" · ");
          return (
            <li key={record.id}>
              <Link to={`/fichas/${record.id}`} className={styles.card}>
                <span className={styles.cardNex}>
                  {data.progression.nex}
                  <small>%</small>
                </span>
                <span className={styles.cardName}>{record.name}</span>
                <span className={styles.cardLine}>{role || "sem classe"}</span>
                <span className={styles.cardLine}>
                  {record.playerName ? `jogador: ${record.playerName}` : "sem jogador"}
                  {record.campaignId && campaignName.get(record.campaignId)
                    ? ` · ${campaignName.get(record.campaignId)}`
                    : ""}
                </span>
                <span className={styles.cardMeta}>mexida {formatRelative(record.updatedAt)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
