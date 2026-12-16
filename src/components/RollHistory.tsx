import { IconHistory } from "@tabler/icons-react";
import { useEffect, useId, useState } from "react";
import { ProfileLink } from "@/components/ProfileLink";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignRolls, useCharacterRolls } from "@/hooks/characters/rolls";
import { rollFromRecord } from "@/utils/dice/dice";
import type { RollRecord } from "@/types/dice";
import { RollDiceValues } from "@/screens/Profile/components/RollDiceValues";

const HISTORY =
  "fixed right-[max(16px,env(safe-area-inset-right))] bottom-[var(--history-bottom)] [--history-bottom:calc(16px+env(safe-area-inset-bottom))] z-[3] grid justify-items-end gap-2 w-[min(320px,calc(100vw-32px))] pointer-events-none *:pointer-events-auto";
const TAB = [
  "inline-flex items-center gap-2 h-10 py-0 px-3 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-raised border border-line-strong rounded-[var(--radius-pill)] shadow-md cursor-pointer",
  "[&_svg]:size-[18px] [&_b]:[font:400_var(--text-touch)/1_var(--font-stencil)] [&_b]:tracking-normal [&_b]:text-inherit",
  "hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[3px]",
].join(" ");
const DRAWER =
  "grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)] data-tools:grid-rows-[auto_auto_minmax(0,1fr)] w-full max-h-[min(420px,calc(100dvh-var(--history-bottom)-120px))] text-text bg-bg border border-line-strong rounded-lg shadow-lg";
const HEAD =
  "flex items-baseline justify-between mx-3 my-0 pt-2.5 pb-1.5 border-b border-line [font:600_var(--text-xs)/1.2_var(--font-sans)] [&_h2]:m-0 [&_h2]:[font:inherit] [&_span]:font-normal [&_span]:text-muted";
const TOOLS = "grid grid-cols-1 gap-2 px-3 pt-2";
const SCOPE = "flex border border-line-strong rounded-md";
const SCOPE_BUTTON =
  "flex-1 h-[30px] [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-transparent border-0 aria-pressed:bg-brand-soft aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)]";
const AGENTS = "flex flex-wrap gap-1.5";
const AGENT_BUTTON =
  "h-[26px] py-0 px-2 [font:400_var(--text-xs)/1_var(--font-sans)] text-muted bg-transparent border border-dashed border-line line-through aria-pressed:text-text aria-pressed:bg-brand-soft aria-pressed:border-solid aria-pressed:border-brand aria-pressed:no-underline";
const LIST = "m-0 py-1 px-0 overflow-auto list-none";
const ENTRY =
  "grid grid-cols-[minmax(0,1fr)_auto] gap-y-1 gap-x-3 py-2 px-3 border-b border-dashed border-line last:border-b-0";
const LABEL = "truncate [font:700_var(--text-sm)/1.2_var(--font-sans)]";
const TOTAL =
  "row-span-2 self-center min-w-[2ch] font-normal text-[length:var(--text-pool)] leading-none [font-family:var(--font-stencil)] tabular-nums text-right";
const DICE =
  "flex flex-wrap items-center gap-[3px] [font:400_var(--text-micro)/1_var(--font-sans)] text-muted [&_time]:ml-auto";
const AGENT = "pr-1 font-bold text-text wrap-anywhere";
const EMPTY = "m-0 p-3 [font:400_var(--text-xs)/1.45_var(--font-sans)] text-muted";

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
    <div data-roll-history className={HISTORY}>
      {open && (
        <RollHistoryPanel
          id={drawerId}
          className={DRAWER}
          characterId={characterId}
          campaignId={campaignId}
          master={master}
        />
      )}
      <button
        type="button"
        className={TAB}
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
    <section
      data-tools={watchesCampaign || undefined}
      id={id}
      className={className}
      aria-label="Histórico de rolagens"
    >
      <header className={HEAD}>
        <h2>Rolagens</h2>
        <span>{showsCampaign ? "campanha" : "esta ficha"}</span>
      </header>
      {watchesCampaign && (
        <div className={TOOLS}>
          <div className={SCOPE} role="group" aria-label="Mostrar rolagens de">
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
    <button
      className={SCOPE_BUTTON}
      type="button"
      aria-pressed={scope === current}
      onClick={() => onPick(scope)}
    >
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
    <div className={AGENTS} role="group" aria-label="Agentes">
      {[...agents].map(([id, name]) => (
        <button
          className={AGENT_BUTTON}
          title={name}
          key={id}
          type="button"
          aria-pressed={!hidden.has(id)}
          onClick={() => onToggle(id)}
        >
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
  if (loading) return <p className={EMPTY}>Carregando…</p>;
  if (failed) return <p className={EMPTY}>Não deu para carregar o histórico.</p>;
  if (rolls.length === 0) {
    return <p className={EMPTY}>{emptyText}</p>;
  }
  return (
    <ol className={LIST}>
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
    <li className={ENTRY}>
      <span className={LABEL}>
        {record.label ?? `${roll.count}d${roll.sides}`}
      </span>
      <strong className={TOTAL}>{roll.total}</strong>
      <span className={DICE}>
        {showsAgent && record.userId && (
          <ProfileLink
            userId={record.userId}
            name={names.get(record.userId) ?? "Sem nome"}
            avatarUrl={record.avatarUrl}
            showName={false}
          />
        )}
        {showsAgent && <span className={AGENT}>{record.characterName}</span>}
        <RollDiceValues record={record} />
        <time dateTime={record.createdAt}>{roll.timestamp.slice(0, 5)}</time>
      </span>
    </li>
  );
}
