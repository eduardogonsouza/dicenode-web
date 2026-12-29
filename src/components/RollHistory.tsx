import { Dialog } from "@base-ui/react/dialog";
import { IconHistory, IconRefresh, IconX } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { ProfileLink } from "@/components/ProfileLink";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignRolls, useCharacterRolls } from "@/hooks/characters/rolls";
import { formatModifier, keptDice, rollFromRecord } from "@/utils/dice/dice";
import { groupPlays, playName, repeatRequest, type Play } from "@/utils/dice/plays";
import { formatTime } from "@/utils/format";
import type { RollRecord, RollRequest } from "@/types/dice";

type Scope = "sheet" | "campaign";

interface RollHistoryProps {
  characterId: string;
  campaignId: string | null;
  master: boolean;
  onRepeat: (request: RollRequest) => void;
}

export function RollHistory(props: RollHistoryProps) {
  const sheetRolls = useCharacterRolls(props.characterId);
  return (
    <div data-roll-history>
      <Dialog.Root>
        <Dialog.Trigger
          render={
            <Button className="max-md:min-h-11 max-[361px]:px-2.5 max-md:[&_svg]:size-[1.3em]" />
          }
        >
          <IconHistory aria-hidden="true" />
          <span>Histórico</span>
          {sheetRolls.data && (
            <b className="max-md:[font:400_var(--text-md)/1_var(--font-stencil)] md:[font:400_var(--text-touch)/1_var(--font-stencil)]">
              {sheetRolls.data.length}
            </b>
          )}
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop
            forceRender
            className="fixed inset-0 z-20 bg-[#000000b3] [transition:opacity_var(--duration-state)_var(--ease-out)] data-starting-style:opacity-0 data-ending-style:opacity-0"
          />
          <Dialog.Popup className="fixed z-20 max-md:inset-x-0 max-md:bottom-0 md:top-1/2 md:left-1/2 md:-translate-1/2 md:w-[min(560px,calc(100vw-24px))] max-md:max-h-[90dvh] md:max-h-[calc(100dvh-32px)] max-md:pb-[env(safe-area-inset-bottom)] overflow-y-auto overscroll-contain text-text bg-surface max-md:border-t md:border border-line max-md:rounded-t-lg md:rounded-lg shadow-lg text-[length:var(--text-md)] leading-[1.35] font-medium [transition:opacity_var(--duration-state)_var(--ease-out)] data-starting-style:opacity-0 data-ending-style:opacity-0">
            <header className="sticky top-0 z-1 flex items-center justify-between py-4 px-5 bg-surface border-b border-line">
              <Dialog.Title className="m-0 [font:700_var(--text-xl)/1.25_var(--font-sans)]">
                Rolagens
              </Dialog.Title>
              <Dialog.Close
                render={<Button className="size-10 pointer-coarse:size-11 px-0" />}
                aria-label="Fechar"
              >
                <IconX aria-hidden="true" />
              </Dialog.Close>
            </header>
            <RollHistoryPanel {...props} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function RollHistoryPanel({ characterId, campaignId, master, onRepeat }: RollHistoryProps) {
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
    <section aria-label="Histórico de rolagens">
      {watchesCampaign && (
        <div className="grid grid-cols-1 gap-2 px-5 pt-4">
          <div
            className="flex border border-line-strong rounded-md"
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
            <AgentFilter rolls={campaignRolls.data ?? []} hidden={hidden} onToggle={toggleAgent} />
          )}
        </div>
      )}
      <RollList
        rolls={rolls}
        loading={source.isPending}
        failed={source.isError}
        showsAgent={showsCampaign}
        onRepeat={showsCampaign ? undefined : onRepeat}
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
      className="flex-1 h-[30px] pointer-coarse:h-11 first:rounded-l-[11px] last:rounded-r-[11px] [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-transparent border-0 aria-pressed:bg-brand-soft aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)]"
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
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Agentes">
      {[...agents].map(([id, name]) => (
        <button
          className="h-[26px] pointer-coarse:h-11 py-0 px-2 [font:400_var(--text-xs)/1_var(--font-sans)] text-muted bg-transparent border border-dashed border-line line-through aria-pressed:text-text aria-pressed:bg-brand-soft aria-pressed:border-solid aria-pressed:border-brand aria-pressed:no-underline"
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

function ListNote({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 py-4 in-[[role=dialog]]:px-5 [font:400_var(--text-md)/1.45_var(--font-sans)] text-muted">
      {children}
    </p>
  );
}

export function RollList({
  rolls,
  loading,
  failed,
  showsAgent,
  names,
  onRepeat,
  emptyText = "Nenhuma rolagem ainda. Clique num atributo ou numa perícia para rolar.",
}: {
  rolls: RollRecord[];
  loading: boolean;
  failed: boolean;
  showsAgent: boolean;
  names: ReadonlyMap<string, string | null>;
  onRepeat?: (request: RollRequest) => void;
  emptyText?: string;
}) {
  if (loading) return <ListNote>Carregando…</ListNote>;
  if (failed) return <ListNote>Não deu para carregar o histórico.</ListNote>;
  if (rolls.length === 0) return <ListNote>{emptyText}</ListNote>;
  return (
    <ol className="grid grid-cols-1 gap-2.5 m-0 pt-4 in-[[role=dialog]]:px-5 not-in-[[role=dialog]]:px-0 pb-6 list-none">
      {groupPlays(rolls).map((play) => (
        <PlayCard
          key={(play.attack ?? play.damage ?? play.roll)?.id}
          play={play}
          showsAgent={showsAgent}
          names={names}
          onRepeat={onRepeat}
        />
      ))}
    </ol>
  );
}

interface PlayCardProps {
  play: Play;
  showsAgent: boolean;
  names: ReadonlyMap<string, string | null>;
  onRepeat?: (request: RollRequest) => void;
}

function PlayCard({ play, showsAgent, names, onRepeat }: PlayCardProps) {
  const { attack, damage, roll } = play;
  const first = attack ?? damage ?? roll;
  if (!first) return null;
  const name = playName(play);
  return (
    <li className="min-w-0 pt-2 pr-2 pb-3.5 pl-4 bg-raised border not-first:border-line first:border-brand rounded-lg text-[length:var(--text-md)] leading-[1.35] font-medium">
      <header className="flex items-center gap-2 min-h-11">
        {showsAgent && first.userId && (
          <ProfileLink
            userId={first.userId}
            name={names.get(first.userId) ?? "Sem nome"}
            avatarUrl={first.avatarUrl}
            showName={false}
          />
        )}
        <div className="flex-1 min-w-0 wrap-anywhere">
          <strong className="block text-[length:var(--text-control)] font-bold">{name}</strong>
          {showsAgent && (
            <span className="text-[length:var(--text-sm)] text-muted">{first.characterName}</span>
          )}
        </div>
        <time
          className="flex-none text-[length:var(--text-sm)] text-muted"
          dateTime={first.createdAt}
        >
          {formatTime(first.createdAt)}
        </time>
        {onRepeat && (
          <button
            type="button"
            className="grid flex-none place-items-center size-8 pointer-coarse:size-11 p-0 text-text bg-transparent border-0 rounded-sm enabled:hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
            aria-label={`Rolar ${name} de novo`}
            onClick={() => onRepeat(repeatRequest(first))}
          >
            <IconRefresh className="size-4" aria-hidden="true" />
          </button>
        )}
      </header>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,150px),1fr))] gap-3 pr-2">
        {attack && <RollPart record={attack} label="Ataque" />}
        {damage && (
          <RollPart
            record={damage}
            label={damage.label?.startsWith("Dano crítico") ? "Dano crítico" : "Dano"}
          />
        )}
        {roll && <RollPart record={roll} label={roll.mode === "sum" ? "Dados" : "Teste"} />}
      </div>
    </li>
  );
}

function RollPart({ record, label }: { record: RollRecord; label: string }) {
  const kept = keptDice(rollFromRecord(record));
  const natural =
    record.sides === 20 && record.mode !== "sum" && record.total - record.modifier === 20;
  return (
    <div className="flex items-center gap-3 min-w-0" data-natural={natural || undefined}>
      <b className="grid flex-none place-items-center min-w-14 h-14 px-2 border border-line-strong rounded-md font-normal [font-family:var(--font-stencil)] text-[length:var(--text-2xl)] leading-none tabular-nums not-in-data-natural:bg-bg in-data-natural:bg-text in-data-natural:text-bg">
        {record.total}
      </b>
      <div>
        <small className="text-[length:var(--text-sm)] font-semibold text-muted">
          {label}
          {natural && " · 20 natural"}
        </small>
        <p className="flex flex-wrap items-center gap-1 m-0 mt-1 font-semibold">
          {record.rolls.map((value, index) => (
            <span
              key={index}
              className="grid place-items-center min-w-6.5 h-6.5 px-0.5 border rounded-sm [font:400_var(--text-md)/1_var(--font-stencil)] not-data-kept:text-muted not-data-kept:border-line data-kept:text-text data-kept:border-muted"
              data-kept={kept[index] || undefined}
            >
              {value}
            </span>
          ))}
          {record.modifier !== 0 && <span>{formatModifier(record.modifier)}</span>}
        </p>
      </div>
    </div>
  );
}
