import { Link } from "react-router";
import { describeError } from "@/api/describeError";
import { Avatar } from "@/components/Avatar";
import { buttonClass } from "@/components/Button";
import { CampaignPanel } from "@/components/CampaignPanel";
import { Notice } from "@/components/Notice";
import { PanelNote } from "@/components/PanelText";
import { firstBars } from "@/utils/systems/blockSheet";
import { PointBars, VitalBars } from "@/components/VitalBars";
import { useThumbnailUrls } from "@/hooks/archive/queries";
import { useInvites, useMembers } from "@/hooks/campaigns/queries";
import { useCampaignCharacters, useOrdemCatalog } from "@/hooks/characters/queries";
import { agentReadiness, agentsByOwner, type MemberAgent } from "@/utils/campaigns/members";
import { withCampaignResource } from "@/utils/campaigns/resource";
import { withCampaign } from "@/utils/campaigns/scope";
import { maxVitals } from "@/utils/characters/sheet";
import { brewsOf } from "@/utils/campaigns/homebrew/brews";
import { plural } from "@/utils/format";
import type { Campaign, CampaignMember } from "@/types/campaigns";

interface AgentRowProps {
  agent: MemberAgent;
  player: string;
  imageUrl: string | undefined;
  campaign: Campaign;
}

function AgentRow({ agent, player, imageUrl, campaign }: AgentRowProps) {
  const { catalog } = useOrdemCatalog(campaign.id, Boolean(brewsOf(campaign.system)?.inCatalog));
  const data = withCampaignResource(agent.data, campaign.resource);
  return (
    <Link
      to={`/fichas/${agent.id}`}
      className="grid grid-cols-[auto_minmax(0,1fr)] @min-[520px]:grid-cols-[auto_minmax(150px,1fr)_minmax(250px,1.1fr)] items-center gap-x-3 gap-y-2.5 @min-[520px]:gap-4 py-3 @min-[520px]:py-2.5 @min-[520px]:px-2 no-underline text-text rounded-sm hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
    >
      <Avatar name={agent.name} url={imageUrl} size="md" />
      <GroupName name={agent.name} detail={`${agent.summary} · ${player}`} />
      <span className="col-span-full @min-[520px]:col-span-1">
        {agent.bars ? (
          <PointBars wrap points={firstBars(agent.bars)} />
        ) : (
          <VitalBars data={data} max={maxVitals(data, catalog)} />
        )}
      </span>
    </Link>
  );
}

function GroupName({ name, detail }: { name: string; detail: string }) {
  return (
    <span className="grid gap-0.5 min-w-0">
      <span className="[font:700_var(--text-lg)/1.35_var(--font-sans)] wrap-anywhere">{name}</span>
      <span className="[font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted wrap-anywhere">
        {detail}
      </span>
    </span>
  );
}

const nameOf = (member: CampaignMember) => member.displayName ?? "Sem nome";

export function GroupPanel({ campaign }: { campaign: Campaign }) {
  const isMaster = campaign.role === "master";
  const members = useMembers(campaign.id);
  const characters = useCampaignCharacters(campaign.id);
  const invites = useInvites(isMaster ? campaign.id : "");
  const agents = agentsByOwner(characters.data ?? []);
  const players = (members.data ?? []).filter(({ role }) => role === "player");
  const images = useThumbnailUrls(
    players.map(({ userId }) => agents.get(userId)?.imageAssetId ?? null),
  );
  const waiting = (invites.data ?? []).filter(({ status }) => status === "pending").length;
  const failed = [members, characters].find(({ isError }) => isError);
  const ready = members.isSuccess && characters.isSuccess;
  const { ready: withAgent, total } = agentReadiness(players, agents);

  return (
    <CampaignPanel
      title="Grupo"
      action={
        <Link
          to={withCampaign("/fichas", campaign.id)}
          className={buttonClass("ghost", "min-h-8 px-3 pointer-coarse:min-h-11")}
        >
          Ver agentes
        </Link>
      }
    >
      {failed && (
        <Notice tone="alert" onRetry={() => void failed.refetch()}>
          {describeError(failed.error)}
        </Notice>
      )}
      {!ready && !failed && <PanelNote role="status">Buscando o grupo…</PanelNote>}
      {ready && total === 0 && <PanelNote>Ninguém joga nesta campanha ainda.</PanelNote>}
      {ready && total > 0 && (
        <ul className="@container grid m-0 p-0 list-none [&>li+li]:border-t [&>li+li]:border-line [&_[data-profile-avatar]]:[--size:52px]">
          {players.map((member) => {
            const agent = agents.get(member.userId);
            return (
              <li key={member.userId}>
                {agent ? (
                  <AgentRow
                    agent={agent}
                    player={nameOf(member)}
                    imageUrl={agent.imageAssetId ? images.get(agent.imageAssetId) : undefined}
                    campaign={campaign}
                  />
                ) : (
                  <span className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 @min-[520px]:gap-4 py-3 @min-[520px]:py-2.5 @min-[520px]:px-2">
                    <Avatar name={nameOf(member)} url={member.avatarUrl} size="md" />
                    <GroupName name={nameOf(member)} detail="Ainda não criou o agente" />
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {ready && (total > 0 || waiting > 0) && (
        <p className="m-0 mt-2 pt-3 [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted border-t border-line">
          {[
            total > 0 && `${withAgent} de ${plural(total, "jogador", "jogadores")} com agente`,
            waiting > 0 && plural(waiting, "convite esperando", "convites esperando"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </CampaignPanel>
  );
}
