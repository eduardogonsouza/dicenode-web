import { IconUserPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { buttonClass } from "@/components/Button";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import { describeError } from "@/api/describeError";
import { useSession } from "@/utils/session/store";
import { agentReadiness, agentsByOwner, type MemberAgent } from "@/utils/campaigns/members";
import { plural } from "@/utils/format";
import { INVITE_PARAM } from "@/utils/campaigns/scope";
import type { Campaign, CampaignMember } from "@/types/campaigns";
import { deleteCampaign, removeMember } from "@/api/campaigns";
import { CampaignAgentEmpty } from "@/components/CampaignAgentEmpty";
import { CampaignForm } from "@/components/CampaignForm";
import { PANEL_MUTED } from "@/components/panelClasses";
import { MemberCard } from "@/components/MemberCard";
import { CampaignCover, useTableOptions } from "./components/CampaignCover";
import { CampaignRolls } from "./components/CampaignRolls";
import { queryKeys, useAction, useInvites, useMembers } from "@/hooks/campaigns/queries";
import { MEMBER_LIST, MEMBER_NAME, MEMBER_WAITING } from "@/components/memberClasses";
import { HOME_CARD, HOME_CARD_TITLE } from "./campaignClasses";

const HOME = "grid content-start gap-5 items-start";

const HOME_CARD_HEAD = "flex flex-wrap items-baseline justify-between gap-2";

const HOME_LINK = [
  "[font:700_var(--text-md)/1.2_var(--font-sans)] text-text underline-offset-[3px] hover:decoration-brand-ink",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[3px]",
  "pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center",
].join(" ");

const HOME_INVITE = "justify-self-start max-sm:justify-self-stretch max-sm:justify-center";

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
  const table = useTableOptions(campaign.role === "master" ? campaign.tabletopId : null);
  const rawOptions: MenuOption[] = [
    ...table.options,
    ...(campaign.role === "master"
      ? [
          { label: "Editar nome e descrição da campanha", onSelect: () => setEditing(true) },
          {
            label: "Mover a campanha para a lixeira",
            onSelect: () => setLeaving("trash"),
            danger: true,
          },
        ]
      : []),
    ...(me && !me.creator
      ? [{ label: "Deixar a campanha", onSelect: () => setLeaving("leave"), danger: true }]
      : []),
  ];
  const options: MenuOption[] = [
    ...rawOptions.filter((option) => !option.danger),
    ...rawOptions.filter((option) => option.danger),
  ];
  const text = LEAVING_TEXT[leaving ?? "trash"];

  return (
    <>
      <OptionsMenu label="Opções" options={options} />
      {table.dialogs}
      <Dialog open={editing} onOpenChange={setEditing} title="Editar campanha">
        <CampaignForm campaign={campaign} onDone={() => setEditing(false)} />
      </Dialog>
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => !open && setLeaving(null)}
        title={text.title}
        description={text.description}
        confirmLabel={text.confirm}
        tone="danger"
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
  loading: boolean;
  agents: ReadonlyMap<string, MemberAgent>;
  myId: string;
}

function GroupCard({ campaign, members, loading, agents, myId }: GroupCardProps) {
  const isMaster = campaign.role === "master";
  const invites = useInvites(isMaster ? campaign.id : "");
  const waiting = (invites.data ?? []).filter(({ status }) => status === "pending").length;
  const membersPath = `/campanhas/${campaign.id}/membros`;

  return (
    <section className={HOME_CARD} aria-labelledby="grupo" data-campaign-group="">
      <header className={HOME_CARD_HEAD}>
        <h2 id="grupo" className={HOME_CARD_TITLE}>
          Grupo
        </h2>
        <Link to={membersPath} className={HOME_LINK}>
          Ver membros
        </Link>
      </header>
      {loading && (
        <p className={PANEL_MUTED} role="status">
          Buscando os membros…
        </p>
      )}
      <ul className={MEMBER_LIST}>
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
          <li className={MEMBER_WAITING}>
            <span className={MEMBER_NAME}>
              {plural(waiting, "convite esperando", "convites esperando")}
            </span>
          </li>
        )}
      </ul>
      {isMaster && (
        <Link
          to={`${membersPath}?${INVITE_PARAM}=1`}
          className={buttonClass("secondary", HOME_INVITE)}
        >
          <IconUserPlus aria-hidden="true" />
          Convidar jogador
        </Link>
      )}
    </section>
  );
}

export function CampaignPage() {
  const { campaign, fallback } = useCampaignRoute();
  const members = useMembers(campaign?.id ?? "");
  const characters = useCampaignCharacters(campaign?.id ?? null);
  const myId = useSession()?.profile.id ?? "";
  if (!campaign) return fallback;

  const groupPending = members.isPending || characters.isPending;
  const list = groupPending ? [] : (members.data ?? []);
  const agents = agentsByOwner(characters.data ?? []);
  const needsAgent = campaign.role !== "master" && characters.isSuccess && !agents.has(myId);

  return (
    <AssetScope campaignId={campaign.id}>
      <CampaignCover
        campaign={campaign}
        readiness={groupPending ? null : agentReadiness(list, agents)}
        primaryAction={!needsAgent}
        options={
          <CampaignOptions campaign={campaign} me={list.find(({ userId }) => userId === myId)} />
        }
      />
      <div className={HOME}>
        {needsAgent && <CampaignAgentEmpty campaign={campaign} />}
        <GroupCard
          campaign={campaign}
          members={list}
          loading={groupPending}
          agents={agents}
          myId={myId}
        />
        {campaign.role === "master" && <CampaignRolls campaignId={campaign.id} />}
      </div>
    </AssetScope>
  );
}
