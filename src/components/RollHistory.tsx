import { IconHistory } from "@tabler/icons-react";
import { useEffect, useId, useState } from "react";
import { ProfileLink } from "@/components/ProfileLink";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignRolls, useCharacterRolls } from "@/hooks/characters/rolls";
import { rollFromRecord } from "@/utils/dice/dice";
import type { RollRecord } from "@/types/dice";
import { RollDiceValues } from "@/screens/Profile/components/RollDiceValues";
import styles from "@/styles/characters.module.scss";

type Scope = "sheet" | "campaign";

interface RollHistoryProps {
  characterId: string;
  campaignId: string | null;
  master: boolean;
}

export function RollHistory({ characterId, campaignId, master }: RollHistoryProps) {
  const [open, setOpen] = useState(false);
  const drawerId = useId();
  const sheetRolls = useCharacterRolls(characterId);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <div className={styles.rollHistory}>
      {open && (
        <RollHistoryPanel
          id={drawerId}
          className={styles.rollHistoryDrawer}
          characterId={characterId}
          campaignId={campaignId}
          master={master}
        />
      )}
      <button
        type="button"
        className={styles.rollHistoryTab}
        aria-expanded={open}
        aria-controls={drawerId}
        onClick={() => setOpen((value) => !value)}
      >
        <IconHistory aria-hidden="true" />
        <span>Histórico</span>
        {sheetRolls.data && <b>{sheetRolls.data.length}</b>}
      </button>
    </div>
  );
}

export function RollHistoryPanel({
  id,
  className,
  characterId,
  campaignId,
  master,
}: RollHistoryProps & { id?: string; className?: string }) {
  const [scope, setScope] = useState<Scope>("sheet");
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const watchesCampaign = master && campaignId !== null;
  const showsCampaign = watchesCampaign && scope === "campaign";
  const sheetRolls = useCharacterRolls(characterId);
  const campaignRolls = useCampaignRolls(campaignId, watchesCampaign);
  const members = useMembers(showsCampaign ? campaignId : "");
  const source = showsCampaign ? campaignRolls : sheetRolls;
  const rolls = (source.data ?? []).filter((roll) => !hidden.has(roll.characterId));

  const toggleAgent = (agentId: string) =>
    setHidden((current) => {
      const next = new Set(current);
      if (!next.delete(agentId)) next.add(agentId);
      return next;
    });

  return (
    <section id={id} className={className} aria-label="Histórico de rolagens">
      <header className={styles.rollHistoryHead}>
        <h2>Rolagens</h2>
        <span>{showsCampaign ? "campanha" : "esta ficha"}</span>
      </header>
      {watchesCampaign && (
        <div className={styles.rollHistoryTools}>
          <div className={styles.rollHistoryScope} role="group" aria-label="Mostrar rolagens de">
            <ScopeButton scope="sheet" current={scope} onPick={setScope}>
              Esta ficha
            </ScopeButton>
            <ScopeButton scope="campaign" current={scope} onPick={setScope}>
              Campanha
            </ScopeButton>
          </div>
          {showsCampaign && (
            <AgentFilter rolls={campaignRolls.data ?? []} hidden={hidden} onToggle={toggleAgent} />
          )}
        </div>
      )}
      <RollList
        rolls={rolls}
        loading={source.isPending}
        failed={source.isError}
        showsAgent={showsCampaign}
        names={new Map((members.data ?? []).map((member) => [member.userId, member.displayName]))}
      />
    </section>
  );
}

function ScopeButton({
  scope,
  current,
  onPick,
  children,
}: {
  scope: Scope;
  current: Scope;
  onPick: (scope: Scope) => void;
  children: string;
}) {
  return (
    <button type="button" aria-pressed={scope === current} onClick={() => onPick(scope)}>
      {children}
    </button>
  );
}

export function AgentFilter({
  rolls,
  hidden,
  onToggle,
}: {
  rolls: RollRecord[];
  hidden: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const agents = new Map(rolls.map((roll) => [roll.characterId, roll.characterName]));
  if (agents.size < 2) return null;
  return (
    <div className={styles.rollHistoryAgents} role="group" aria-label="Agentes">
      {[...agents].map(([id, name]) => (
        <button key={id} type="button" aria-pressed={!hidden.has(id)} onClick={() => onToggle(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

export function RollList({
  rolls,
  loading,
  failed,
  showsAgent,
  names,
  emptyText = "Nenhuma rolagem ainda. Clique num atributo ou numa perícia para rolar.",
}: {
  rolls: RollRecord[];
  loading: boolean;
  failed: boolean;
  showsAgent: boolean;
  names: ReadonlyMap<string, string | null>;
  emptyText?: string;
}) {
  if (loading) return <p className={styles.rollHistoryEmpty}>Carregando…</p>;
  if (failed) return <p className={styles.rollHistoryEmpty}>Não deu para carregar o histórico.</p>;
  if (rolls.length === 0) {
    return <p className={styles.rollHistoryEmpty}>{emptyText}</p>;
  }
  return (
    <ol className={styles.rollHistoryList}>
      {rolls.map((record) => (
        <RollEntry key={record.id} record={record} showsAgent={showsAgent} names={names} />
      ))}
    </ol>
  );
}

interface RollEntryProps {
  record: RollRecord;
  showsAgent: boolean;
  names: ReadonlyMap<string, string | null>;
}

function RollEntry({ record, showsAgent, names }: RollEntryProps) {
  const roll = rollFromRecord(record);
  return (
    <li className={styles.rollHistoryEntry}>
      <span className={styles.rollHistoryLabel}>
        {record.label ?? `${roll.count}d${roll.sides}`}
      </span>
      <strong className={styles.rollHistoryTotal}>{roll.total}</strong>
      <span className={styles.rollHistoryDice}>
        {showsAgent && record.userId && (
          <ProfileLink
            userId={record.userId}
            name={names.get(record.userId) ?? "Sem nome"}
            avatarUrl={record.avatarUrl}
            showName={false}
          />
        )}
        {showsAgent && <span className={styles.rollHistoryAgent}>{record.characterName}</span>}
        <RollDiceValues record={record} />
        <time dateTime={record.createdAt}>{roll.timestamp.slice(0, 5)}</time>
      </span>
    </li>
  );
}
