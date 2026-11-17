import { IconHistory } from "@tabler/icons-react";
import { useEffect, useId, useState } from "react";
import { useCampaignRolls, useCharacterRolls } from "@/hooks/characters/rolls";
import { formatModifier, keptDice, rollFromRecord } from "@/utils/dice/dice";
import type { RollRecord } from "@/types/dice";
import styles from "@/styles/characters.module.scss";

type Scope = "sheet" | "campaign";

interface RollHistoryProps {
  characterId: string;
  campaignId: string | null;
  master: boolean;
}

export function RollHistory({ characterId, campaignId, master }: RollHistoryProps) {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<Scope>("sheet");
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const drawerId = useId();
  const watchesCampaign = master && campaignId !== null;
  const sheetRolls = useCharacterRolls(characterId);
  const campaignRolls = useCampaignRolls(campaignId, watchesCampaign && open);
  const showsCampaign = watchesCampaign && scope === "campaign";
  const source = showsCampaign ? campaignRolls : sheetRolls;
  const rolls = (source.data ?? []).filter((roll) => !hidden.has(roll.characterId));

  const toggleAgent = (id: string) =>
    setHidden((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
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
        <section
          id={drawerId}
          className={styles.rollHistoryDrawer}
          aria-label="Histórico de rolagens"
        >
          <header className={styles.rollHistoryHead}>
            <h2>Rolagens</h2>
            <span>{showsCampaign ? "campanha" : "esta ficha"}</span>
          </header>
          {watchesCampaign && (
            <div className={styles.rollHistoryTools}>
              <div
                className={styles.rollHistoryScope}
                role="group"
                aria-label="Mostrar rolagens de"
              >
                <ScopeButton scope="sheet" current={scope} onPick={setScope}>
                  Esta ficha
                </ScopeButton>
                <ScopeButton scope="campaign" current={scope} onPick={setScope}>
                  Campanha
                </ScopeButton>
              </div>
              {showsCampaign && (
                <AgentFilter
                  rolls={campaignRolls.data ?? []}
                  hidden={hidden}
                  onToggle={toggleAgent}
                />
              )}
            </div>
          )}
          <RollList
            rolls={rolls}
            loading={source.isPending}
            failed={source.isError}
            showsAgent={showsCampaign}
          />
        </section>
      )}
      <button
        type="button"
        className={styles.rollHistoryTab}
        aria-expanded={open}
        aria-controls={drawerId}
        onClick={() => setOpen((value) => !value)}
      >
        <IconHistory aria-hidden="true" />
        Histórico
        {sheetRolls.data && <b>{sheetRolls.data.length}</b>}
      </button>
    </div>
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

function AgentFilter({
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

function RollList({
  rolls,
  loading,
  failed,
  showsAgent,
}: {
  rolls: RollRecord[];
  loading: boolean;
  failed: boolean;
  showsAgent: boolean;
}) {
  if (loading) return <p className={styles.rollHistoryEmpty}>Carregando…</p>;
  if (failed) return <p className={styles.rollHistoryEmpty}>Não deu para carregar o histórico.</p>;
  if (rolls.length === 0) {
    return (
      <p className={styles.rollHistoryEmpty}>
        Nenhuma rolagem ainda. Clique num atributo ou numa perícia para rolar.
      </p>
    );
  }
  return (
    <ol className={styles.rollHistoryList}>
      {rolls.map((record) => (
        <RollEntry key={record.id} record={record} showsAgent={showsAgent} />
      ))}
    </ol>
  );
}

function RollEntry({ record, showsAgent }: { record: RollRecord; showsAgent: boolean }) {
  const roll = rollFromRecord(record);
  const kept = keptDice(roll);
  const marksKept = kept.includes(false);
  return (
    <li className={styles.rollHistoryEntry}>
      <span className={styles.rollHistoryLabel}>
        {record.label ?? `${roll.count}d${roll.sides}`}
      </span>
      <strong className={styles.rollHistoryTotal}>{roll.total}</strong>
      <span className={styles.rollHistoryDice}>
        {showsAgent && <span className={styles.rollHistoryAgent}>{record.characterName}</span>}
        {roll.rolls.map((value, index) => (
          <span key={index} data-kept={(marksKept && kept[index]) || undefined}>
            {value}
          </span>
        ))}
        {roll.modifier !== 0 && <span data-modifier>{formatModifier(roll.modifier)}</span>}
        <time dateTime={record.createdAt}>{roll.timestamp.slice(0, 5)}</time>
      </span>
    </li>
  );
}
