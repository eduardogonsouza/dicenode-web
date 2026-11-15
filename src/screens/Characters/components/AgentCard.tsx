import { Link } from "react-router";
import { normalizeCharacter } from "@/utils/character/normalize";
import { formatRelative } from "@/utils/format";
import type { CharacterRecord } from "@/types/character";
import styles from "@/styles/characters.module.scss";

interface AgentCardProps {
  record: CharacterRecord;
  campaignName?: string;
}

export function AgentCard({ record, campaignName }: AgentCardProps) {
  const { data } = normalizeCharacter(record.data);
  const role = [data.klass?.label, data.origin?.label].filter(Boolean).join(" · ");
  return (
    <Link to={`/fichas/${record.id}`} className={styles.charactersCard}>
      <span className={styles.charactersCardNex}>
        {data.progression.nex}
        <small>%</small>
      </span>
      <span className={styles.charactersCardName}>{record.name}</span>
      <span className={styles.charactersCardLine}>{role || "sem classe"}</span>
      <span className={styles.charactersCardLine}>
        {record.playerName ? `jogador: ${record.playerName}` : "sem jogador"}
        {campaignName ? ` · ${campaignName}` : ""}
      </span>
      <span className={styles.charactersCardMeta}>mexida {formatRelative(record.updatedAt)}</span>
    </Link>
  );
}

interface AgentCardsProps {
  records: CharacterRecord[];
  campaignNameOf?: (record: CharacterRecord) => string | undefined;
}

export function AgentCards({ records, campaignNameOf }: AgentCardsProps) {
  return (
    <ul className={styles.charactersCards}>
      {records.map((record) => (
        <li key={record.id}>
          <AgentCard record={record} campaignName={campaignNameOf?.(record)} />
        </li>
      ))}
    </ul>
  );
}
