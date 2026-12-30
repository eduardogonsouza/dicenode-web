import { describeError } from "@/api/describeError";
import { CampaignPanel } from "@/components/CampaignPanel";
import { MemberCard } from "@/components/MemberCard";
import { MemberList } from "@/components/MemberParts";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { PanelNote } from "@/components/PanelText";
import { useInvites, useMembers } from "@/hooks/campaigns/queries";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import { agentsByOwner } from "@/utils/campaigns/members";
import { useSession } from "@/utils/session/store";
import { InviteCard, PendingInvites } from "./components/Invites";

export function MembersPage() {
  const { campaign, fallback } = useCampaignRoute();
  const members = useMembers(campaign?.id ?? "");
  const invites = useInvites(campaign?.role === "master" ? campaign.id : "");
  const characters = useCampaignCharacters(campaign?.id ?? null);
  const myId = useSession()?.profile.id ?? "";
  if (!campaign) return fallback;

  const isMaster = campaign.role === "master";
  const list = members.data ?? [];
  const ordered = [
    ...list.filter(({ role }) => role === "master"),
    ...list.filter(({ role }) => role === "player"),
  ];
  const agents = agentsByOwner(characters.data ?? []);
  const pending = isMaster ? (invites.data ?? []).filter(({ status }) => status === "pending") : [];

  return (
    <>
      <PageHeader title="Membros" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        {isMaster && (
          <InviteCard campaignId={campaign.id} pendingIds={new Set(pending.map(({ id }) => id))} />
        )}
        <CampaignPanel
          title="Na campanha"
          action={
            members.data && (
              <span className="[font-family:var(--font-stencil)] text-[length:var(--text-lg)] tabular-nums text-muted">
                {ordered.length}
              </span>
            )
          }
        >
          {members.isPending && <PanelNote role="status">Buscando os membros…</PanelNote>}
          {members.isError && (
            <Notice tone="alert" onRetry={() => void members.refetch()}>
              {describeError(members.error)}
            </Notice>
          )}
          {isMaster && invites.isError && (
            <Notice tone="alert" onRetry={() => void invites.refetch()}>
              Não foi possível abrir os convites. {describeError(invites.error)}
            </Notice>
          )}
          <MemberList>
            {ordered.map((member) => (
              <MemberCard
                key={member.userId}
                campaignId={campaign.id}
                member={member}
                agent={agents.get(member.userId)}
                isMe={member.userId === myId}
                editable={isMaster && !member.creator && member.userId !== myId}
              />
            ))}
            <PendingInvites campaignId={campaign.id} invites={pending} />
          </MemberList>
        </CampaignPanel>
      </div>
    </>
  );
}
