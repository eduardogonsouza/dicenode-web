import { IconHelp } from "@tabler/icons-react";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/Button";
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
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/pages.module.scss";

interface SummaryItem {
  count: number;
  one: string;
  many: string;
}

function GroupSummary({ items }: { items: readonly SummaryItem[] }) {
  return (
    <ul className={`${styles.membersSummary} max-sm:grid-cols-2`} aria-label="Resumo do grupo">
      {items.map((item) => (
        <li key={item.many}>
          <span className={styles.membersCount}>{item.count}</span>
          {item.count === 1 ? item.one : item.many}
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
    <section className={styles.membersPart} aria-labelledby={id}>
      <h3 id={id} className={styles.membersPartTitle}>
        {title}
        <span className={styles.membersPartCount}>{count}</span>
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
      <div
        className={`${styles.membersLayout} max-[861px]:grid-cols-1`}
        data-guide-hidden={!guideVisible || undefined}
      >
        <section
          className={`${sheet.sheetPaper} max-md:p-5 ${styles.membersSheet}`}
          aria-labelledby="grupo"
        >
          <div className={styles.membersHeadRow}>
            <h2 id="grupo" className={styles.membersTitle}>
              Grupo da campanha
            </h2>
            {!guideVisible && (
              <Button tone="secondary" onClick={() => setGuideVisible(true)}>
                <IconHelp aria-hidden="true" />
                Como funciona
              </Button>
            )}
          </div>
          {members.isPending && <p className={sheet.sheetMuted}>Buscando os membros…</p>}
          {members.isError && (
            <p className={sheet.sheetError} role="alert">
              {describeError(members.error)}
            </p>
          )}
          {members.data && (
            <>
              <GroupSummary
                items={[
                  { count: masters.length, one: "Mestre", many: "Mestres" },
                  { count: players.length, one: "Jogador", many: "Jogadores" },
                  {
                    count: players.filter(({ userId }) => !agents.has(userId)).length,
                    one: "Sem agente",
                    many: "Sem agente",
                  },
                  ...(isMaster
                    ? [{ count: pending.length, one: "Esperando", many: "Esperando" }]
                    : []),
                ]}
              />
              <GroupPart id="mestres" title="Mestres" count={masters.length}>
                <ul className={styles.membersList}>{masters.map(card)}</ul>
              </GroupPart>
              <GroupPart id="jogadores" title="Jogadores" count={players.length}>
                {players.length === 0 ? (
                  <p className={sheet.sheetMuted}>Nenhum jogador ainda.</p>
                ) : (
                  <ul className={styles.membersList}>{players.map(card)}</ul>
                )}
              </GroupPart>
            </>
          )}
          {pending.length > 0 && (
            <GroupPart id="esperando" title="Esperando resposta" count={pending.length}>
              <PendingInvites campaignId={campaign.id} invites={pending} />
            </GroupPart>
          )}
          {isMaster && (
            <InviteCard
              campaignId={campaign.id}
              pendingIds={new Set(pending.map(({ id }) => id))}
            />
          )}
        </section>
        {guideVisible && <MembersGuide isMaster={isMaster} onHide={() => setGuideVisible(false)} />}
      </div>
    </>
  );
}
