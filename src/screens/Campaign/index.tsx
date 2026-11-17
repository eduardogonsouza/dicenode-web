import { IconUserPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { buttonClass } from "@/components/Button";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import { Notice } from "@/components/Notice";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { PageHeader } from "@/components/PageHeader";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import { describeError } from "@/api/describeError";
import { useSession } from "@/utils/session/store";
import { agentReadiness, agentsByOwner, type MemberAgent } from "@/utils/campaigns/members";
import { plural } from "@/utils/format";
import type { Campaign, CampaignMember } from "@/types/campaigns";
import { deleteCampaign, removeMember } from "@/api/campaigns";
import { CampaignForm } from "@/components/campaigns/CampaignForm";
import { MemberCard } from "@/components/campaigns/MemberCard";
import { TabletopSection } from "@/components/campaigns/TabletopSection";
import {
  queryKeys,
  useAction,
  useCampaign,
  useInvites,
  useMembers,
} from "@/hooks/campaigns/queries";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/pages.module.scss";

type Leaving = "trash" | "leave";

const LEAVING_TEXT: Record<Leaving, { title: string; description: string; confirm: string }> = {
  trash: {
    title: "Mover a campanha para a lixeira?",
    description:
      "A campanha some da gaveta de todos os membros e fica na lixeira, de onde dá para restaurar.",
    confirm: "Mover para a lixeira",
  },
  leave: {
    title: "Deixar a campanha?",
    description: "Você deixa de ver esta campanha. Para voltar, vai precisar de um novo convite.",
    confirm: "Deixar a campanha",
  },
};

function CampaignOptions({ campaign, me }: { campaign: Campaign; me: CampaignMember | undefined }) {
  const navigate = useNavigate();
  const myId = useSession()?.profile.id ?? "";
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const trash = useAction(
    () => deleteCampaign(campaign.id),
    [queryKeys.campaigns, queryKeys.trashedCampaigns],
  );
  const leave = useAction(() => removeMember(campaign.id, myId), [queryKeys.campaigns]);
  const action = leaving === "trash" ? trash : leave;
  const options: MenuOption[] = [
    ...(campaign.role === "master"
      ? [
          { label: "Editar nome e descrição", onSelect: () => setEditing(true) },
          {
            label: "Mover campanha para a lixeira",
            onSelect: () => setLeaving("trash"),
            danger: true,
          },
        ]
      : []),
    ...(me && !me.creator
      ? [{ label: "Deixar a campanha", onSelect: () => setLeaving("leave"), danger: true }]
      : []),
  ];
  const text = LEAVING_TEXT[leaving ?? "trash"];

  return (
    <>
      <OptionsMenu label="Opções da campanha" options={options} />
      <Dialog open={editing} onOpenChange={setEditing} title="Editar campanha">
        <CampaignForm campaign={campaign} onDone={() => setEditing(false)} />
      </Dialog>
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => !open && setLeaving(null)}
        title={text.title}
        description={text.description}
        confirmLabel={text.confirm}
        pending={action.isPending}
        error={action.isError ? describeError(action.error) : null}
        onConfirm={() => action.mutate(undefined, { onSuccess: () => void navigate("/campanhas") })}
      />
    </>
  );
}

interface GroupCardProps {
  campaign: Campaign;
  members: readonly CampaignMember[];
  agents: ReadonlyMap<string, MemberAgent>;
  myId: string;
}

function GroupCard({ campaign, members, agents, myId }: GroupCardProps) {
  const isMaster = campaign.role === "master";
  const invites = useInvites(isMaster ? campaign.id : "");
  const waiting = (invites.data ?? []).filter(({ status }) => status === "pending").length;
  const membersPath = `/campanhas/${campaign.id}/membros`;

  return (
    <section className={`${sheet.sheetPaper} ${styles.campaignHomeCard}`} aria-labelledby="grupo">
      <header className={styles.campaignHomeCardHead}>
        <h2 id="grupo" className={styles.campaignHomeCardTitle}>
          Grupo
        </h2>
        <Link to={membersPath} className={styles.campaignHomeLink}>
          Ver membros
        </Link>
      </header>
      <ul className={styles.membersList}>
        {members.map((member) => (
          <li key={member.userId}>
            <MemberCard
              campaignId={campaign.id}
              member={member}
              agent={agents.get(member.userId)}
              isMe={member.userId === myId}
              editable={false}
            />
          </li>
        ))}
        {waiting > 0 && (
          <li className={`${styles.membersCard} ${styles.membersWaiting}`}>
            <span className={styles.membersName}>
              {plural(waiting, "convite esperando", "convites esperando")}
            </span>
          </li>
        )}
      </ul>
      {isMaster && (
        <Link to={membersPath} className={buttonClass("ink", styles.campaignHomeInvite)}>
          <IconUserPlus aria-hidden="true" />
          Convidar jogador
        </Link>
      )}
    </section>
  );
}

function CampaignMissing() {
  return (
    <Notice
      tone="status"
      actions={
        <Link to="/campanhas" className={buttonClass("plain")}>
          Todas as campanhas
        </Link>
      }
    >
      Essa campanha não está na sua gaveta: ela pode ter ido para a lixeira ou você saiu dela.
    </Notice>
  );
}

export function useCampaignRoute() {
  const { campaignId = "" } = useParams();
  const { campaign, query } = useCampaign(campaignId);
  const fallback = query.isPending ? (
    <Notice tone="status">Abrindo a campanha…</Notice>
  ) : query.isError ? (
    <Notice tone="alert" onRetry={() => void query.refetch()}>
      {describeError(query.error)}
    </Notice>
  ) : (
    <CampaignMissing />
  );
  return { campaign, fallback };
}

export function CampaignPage() {
  const { campaign, fallback } = useCampaignRoute();
  const members = useMembers(campaign?.id ?? "");
  const characters = useCampaignCharacters(campaign?.id ?? null);
  const myId = useSession()?.profile.id ?? "";
  if (!campaign) return fallback;

  const list = members.data ?? [];
  const agents = agentsByOwner(characters.data ?? []);

  return (
    <>
      <PageHeader
        title={campaign.name}
        hint={campaign.description}
        actions={
          <CampaignOptions campaign={campaign} me={list.find(({ userId }) => userId === myId)} />
        }
      />
      <AssetScope campaignId={campaign.id}>
        <div className={styles.campaignHome}>
          <section
            className={`${sheet.sheetPaper} ${styles.campaignHomeCard}`}
            aria-labelledby="mesa"
          >
            <h2 id="mesa" className={styles.campaignHomeCardTitle}>
              Mesa
            </h2>
            <TabletopSection
              campaign={campaign}
              isMaster={campaign.role === "master"}
              readiness={agentReadiness(list, agents)}
            />
          </section>
          <GroupCard campaign={campaign} members={list} agents={agents} myId={myId} />
        </div>
      </AssetScope>
    </>
  );
}
