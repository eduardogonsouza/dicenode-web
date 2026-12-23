import { IconHelp } from "@tabler/icons-react";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/Button";
import { LoadingBlocks } from "@/components/LoadingBlocks";
import { PageHeader } from "@/components/PageHeader";
import { describeError } from "@/api/describeError";
import { useMediaQuery } from "@/hooks/browser";
import { readStored, writeStored } from "@/utils/storage";
import { useSession } from "@/utils/session/store";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { useInvites, useMembers } from "@/hooks/campaigns/queries";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import type { CampaignMember } from "@/types/campaigns";
import { InviteCard, PendingInvites } from "./components/Invites";
import { MemberCard } from "@/components/MemberCard";
import { agentsByOwner } from "@/utils/campaigns/members";
import { MembersGuide } from "./components/MembersGuide";
import { PANEL_ERROR, PANEL_MUTED } from "@/components/panelClasses";
import { SHEET_PAPER } from "@/components/sheetClasses";
import { MEMBER_LIST } from "@/components/memberClasses";
const LAYOUT =
  "grid grid-cols-1 gap-5 items-start min-[861px]:not-data-guide-hidden:grid-cols-[minmax(0,1fr)_300px]";
const SHEET = `${SHEET_PAPER} gap-5`;
const HEAD_ROW = "flex flex-wrap items-center justify-between gap-3";
const TITLE = "m-0 [font:800_var(--text-time)/1.2_var(--font-sans)]";
const SUMMARY = [
  "grid grid-cols-[repeat(4,max-content)] max-sm:grid-cols-2 gap-1.5 m-0 px-0 pt-0 pb-3 list-none border-b border-solid border-line",
  "[&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_li]:py-1.5 [&_li]:px-2.5 [&_li]:[font:600_var(--text-xs)/1.2_var(--font-sans)]",
  "[&_li]:text-muted [&_li]:bg-raised [&_li]:rounded-sm",
].join(" ");
const COUNT =
  "[font-family:var(--font-stencil)] text-[length:var(--text-touch)] font-normal leading-none tabular-nums text-text";
const PART = "grid gap-2.5";
const PART_TITLE =
  "flex items-baseline gap-2 m-0 [font:800_var(--text-control)/1.2_var(--font-sans)]";
const PART_COUNT = "[font:400_var(--text-lg)/1_var(--font-stencil)] text-muted";
interface SummaryItem {
  count: number;
  one: string;
  many: string;
}
function GroupSummary({ items }: { items: readonly SummaryItem[] }) {
  return (
    <ul className={SUMMARY} aria-label="Resumo do grupo">
      {items.map((item) => (
        <li key={item.many}>
          {item.many === "Esperando" && item.count > 0 ? (
            <a href="#esperando" className="pending-link">
              {item.count} pendente{item.count > 1 ? "s" : ""}
            </a>
          ) : (
            <>
              <span className={COUNT}>{item.count}</span>
              {item.count === 1 ? item.one : item.many}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
interface GroupPartProps {
  id: string;
  title: string;
  count: number;
  children: React.ReactNode;
}
function GroupPart({ id, title, count, children }: GroupPartProps) {
  return (
    <section className={PART} aria-labelledby={id}>
      <h3 id={id} className={PART_TITLE}>
        {title}
        <span className={PART_COUNT}>{count}</span>
      </h3>
      {children}
    </section>
  );
}
const GUIDE_HIDDEN_KEY = "dicenode:membros-guia-oculto";
function useMembersGuide() {
  const wide = useMediaQuery("(min-width: 861px)");
  const [stored, setStored] = useState<boolean | null>(() =>
    readStored(GUIDE_HIDDEN_KEY, z.boolean()),
  );
  const visible = stored === null ? wide : !stored;
  const setVisible = (next: boolean) => {
    setStored(!next);
    writeStored(GUIDE_HIDDEN_KEY, !next);
  };
  return [visible, setVisible] as const;
}
export function MembersPage() {
  const { campaign, fallback } = useCampaignRoute();
  const [guideVisible, setGuideVisible] = useMembersGuide();
  const members = useMembers(campaign?.id ?? "");
  const invites = useInvites(campaign?.role === "master" ? campaign.id : "");
  const characters = useCampaignCharacters(campaign?.id ?? null);
  const myId = useSession()?.profile.id ?? "";
  if (!campaign) return fallback;
  const isMaster = campaign.role === "master";
  const list = members.data ?? [];
  const masters = list.filter(({ role }) => role === "master");
  const players = list.filter(({ role }) => role === "player");
  const agents = agentsByOwner(characters.data ?? []);
  const pending = isMaster ? (invites.data ?? []).filter(({ status }) => status === "pending") : [];
  const card = (member: CampaignMember) => (
    <li key={member.userId}>
      <MemberCard
        campaignId={campaign.id}
        member={member}
        agent={agents.get(member.userId)}
        isMe={member.userId === myId}
        editable={isMaster && !member.creator && member.userId !== myId}
      />
    </li>
  );
  return (
    <>
      <PageHeader title="Membros" />
      <div className={LAYOUT} data-guide-hidden={!guideVisible || undefined}>
        <section className={SHEET} aria-labelledby="grupo">
          <div className={HEAD_ROW}>
            <h2 id="grupo" className={TITLE}>
              Grupo da campanha
            </h2>
            {!guideVisible && (
              <Button tone="secondary" onClick={() => setGuideVisible(true)}>
                <IconHelp aria-hidden="true" />
                Como funciona
              </Button>
            )}
          </div>
          {
            <>
              {isMaster && (
                <InviteCard
                  campaignId={campaign.id}
                  pendingIds={new Set(pending.map(({ id }) => id))}
                />
              )}
            </>
          }
          {members.isPending && <LoadingBlocks label="Buscando os membros…" count={4} />}
          {members.isError && (
            <p className={PANEL_ERROR} role="alert">
              {describeError(members.error)}
            </p>
          )}
          {members.data && (
            <>
              <GroupSummary
                items={[
                  {
                    count: masters.length,
                    one: "Mestre",
                    many: "Mestres",
                  },
                  {
                    count: players.length,
                    one: "Jogador",
                    many: "Jogadores",
                  },
                  {
                    count: players.filter(({ userId }) => !agents.has(userId)).length,
                    one: "Sem agente",
                    many: "Sem agente",
                  },
                  ...(isMaster
                    ? [
                        {
                          count: pending.length,
                          one: "Esperando",
                          many: "Esperando",
                        },
                      ]
                    : []),
                ]}
              />
              <GroupPart id="mestres" title="Mestres" count={masters.length}>
                <ul className={MEMBER_LIST}>{masters.map(card)}</ul>
              </GroupPart>
              <GroupPart id="jogadores" title="Jogadores" count={players.length}>
                {players.length === 0 ? (
                  <p className={PANEL_MUTED}>Nenhum jogador ainda.</p>
                ) : (
                  <ul className={MEMBER_LIST}>{players.map(card)}</ul>
                )}
              </GroupPart>
            </>
          )}
          {pending.length > 0 && (
            <GroupPart id="esperando" title="Esperando resposta" count={pending.length}>
              <PendingInvites campaignId={campaign.id} invites={pending} />
            </GroupPart>
          )}
        </section>
        {guideVisible && <MembersGuide isMaster={isMaster} onHide={() => setGuideVisible(false)} />}
      </div>
    </>
  );
}
