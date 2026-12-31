import { totalUnit } from "@/utils/dice/dice";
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
import { ProfileLabel } from "@/components/ProfileParts";

type ProfileStats = NonNullable<UserProfile["stats"]>;

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="grid gap-0.5 py-2.5 px-3 bg-bg border border-solid border-line rounded-md [&_b]:[font:400_var(--text-display-lg)/1_var(--font-stencil)] [&_small]:[font:400_var(--text-md)/1.3_var(--font-sans)] [&_small]:text-muted">
      <ProfileLabel>{label}</ProfileLabel>
      <b>{value}</b>
      {note && <small>{note}</small>}
    </div>
  );
}

function Stats({ stats }: { stats: ProfileStats }) {
  const { highest, unluckiest } = stats;
  return (
    <div className="grid [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))] gap-2">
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
    <li className="grid [grid-template-columns:minmax(0,1fr)_auto_auto] gap-[2px_14px] items-baseline py-2 px-3 bg-bg border border-solid border-line rounded-md [&_strong]:[font:400_var(--text-nav-title-sm)/1_var(--font-stencil)] [&_time]:[grid-column:1/-1] [&_time]:[font:400_var(--text-xs)/1.3_var(--font-sans)] [&_time]:text-muted">
      <span className="grid [&_b]:[font:700_var(--text-lg)/1.3_var(--font-sans)] [&_span]:[font:400_var(--text-md)/1.3_var(--font-sans)] [&_span]:text-muted">
        <b>{roll.characterName}</b>
        {roll.label && <span>{roll.label}</span>}
      </span>
      <span className="flex flex-wrap gap-[3px] items-center [font:400_var(--text-sm)/1_var(--font-sans)] text-muted">
        <RollDiceValues record={roll} />
      </span>
      <strong>
        {roll.total}
        {totalUnit(roll) && (
          <small className="ml-1 [font:600_var(--text-sm)/1.2_var(--font-sans)]">
            {totalUnit(roll)}
          </small>
        )}
      </strong>
      <time dateTime={roll.createdAt}>{formatDateTime(roll.createdAt)}</time>
    </li>
  );
}

function RollList({ userId }: { userId: string }) {
  const rolls = useUserRolls(userId);
  if (!rolls.data) {
    return rolls.isError ? (
      <Notice tone="alert" onRetry={() => void rolls.refetch()}>
        {describeError(rolls.error)}
      </Notice>
    ) : (
      <p role="status">Carregando…</p>
    );
  }
  const records = rolls.data.pages.flat();
  if (records.length === 0) {
    return <EmptyState bare icon={IconDice5} title="Nenhuma rolagem ainda" />;
  }
  return (
    <>
      <ol className="grid gap-1">
        {records.map((roll) => (
          <RollRow key={roll.id} roll={roll} />
        ))}
      </ol>
      {rolls.isFetchNextPageError && <Notice tone="alert">{describeError(rolls.error)}</Notice>}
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
