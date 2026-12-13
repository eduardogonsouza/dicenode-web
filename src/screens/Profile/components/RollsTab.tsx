import { IconDice5 } from "@tabler/icons-react";
import { describeError } from "@/api/describeError";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/Button";
import { RollDiceValues } from "./RollDiceValues";
import { Notice } from "@/components/Notice";
import { useUserRolls } from "@/hooks/profile/queries";
import type { RollRecord } from "@/types/dice";
import type { UserProfile } from "@/types/profile";
import { formatDateTime, formatDecimal } from "@/utils/format";
import styles from "@/styles/profile.module.scss";

type ProfileStats = NonNullable<UserProfile["stats"]>;

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className={styles.profileStat}>
      <span className={styles.profileLabel}>{label}</span>
      <b>{value}</b>
      {note && <small>{note}</small>}
    </div>
  );
}

function Stats({ stats }: { stats: ProfileStats }) {
  const { highest, unluckiest } = stats;
  return (
    <div className={styles.profileStats}>
      <Stat label="Rolagens nas fichas" value={stats.rolls} />
      <Stat label="20 natural" value={stats.naturalTwenties} />
      {highest && (
        <Stat
          label="Maior rolagem"
          value={highest.total}
          note={highest.label ?? `d${highest.sides}`}
        />
      )}
      {unluckiest && (
        <Stat
          label="Dado azarado"
          value={`d${unluckiest.sides}`}
          note={`média ${formatDecimal(unluckiest.average)}`}
        />
      )}
    </div>
  );
}

function RollRow({ roll }: { roll: RollRecord }) {
  return (
    <li className={styles.profileRoll}>
      <span className={styles.profileRollWho}>
        <b>{roll.characterName}</b>
        {roll.label && <span>{roll.label}</span>}
      </span>
      <span className={styles.profileRollDice}>
        <RollDiceValues record={roll} />
      </span>
      <strong>{roll.total}</strong>
      <time dateTime={roll.createdAt}>{formatDateTime(roll.createdAt)}</time>
    </li>
  );
}

function RollList({ userId }: { userId: string }) {
  const rolls = useUserRolls(userId);
  if (rolls.isError) return <Notice tone="alert">{describeError(rolls.error)}</Notice>;
  if (!rolls.data) return <p role="status">Carregando…</p>;
  const records = rolls.data.pages.flat();
  if (records.length === 0) {
    return <EmptyState bare icon={IconDice5} title="Nenhuma rolagem ainda" />;
  }
  return (
    <>
      <ol className={styles.profileRolls}>
        {records.map((roll) => (
          <RollRow key={roll.id} roll={roll} />
        ))}
      </ol>
      {rolls.hasNextPage && (
        <Button
          tone="secondary"
          disabled={rolls.isFetchingNextPage}
          onClick={() => void rolls.fetchNextPage()}
        >
          Carregar mais
        </Button>
      )}
    </>
  );
}

export function RollsTab({ profile }: { profile: UserProfile }) {
  return (
    <>
      {profile.stats && <Stats stats={profile.stats} />}
      <RollList userId={profile.userId} />
    </>
  );
}
