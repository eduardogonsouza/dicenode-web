import { IconCalendar } from "@tabler/icons-react";
import { Link } from "react-router";
import { Avatar } from "@/components/Avatar";
import { buttonClass } from "@/components/Button";
import { BannerActions, CampaignBanner } from "@/components/CampaignBanner";
import { CampaignOptions } from "@/components/CampaignOptions";
import { RoleTag } from "@/components/RoleTag";
import { TableLink } from "@/components/TableLink";
import { useMembers } from "@/hooks/campaigns/queries";
import { tableLine } from "@/utils/campaigns/campaignBrowse";
import { sessionLabel, upcomingSession } from "@/utils/campaigns/session";
import { plural } from "@/utils/format";
import type { Campaign } from "@/types/campaigns";

const FACES = 6;

export function LatestCampaign({ campaign }: { campaign: Campaign }) {
  const members = useMembers(campaign.id);
  const players = (members.data ?? []).filter(({ role }) => role === "player");
  const line = [
    players.length > 0 && plural(players.length, "jogador", "jogadores"),
    tableLine(campaign),
  ];
  const sessionAt = upcomingSession(campaign.nextSessionAt);
  const tags = (
    <span className="flex flex-wrap items-center gap-2">
      <RoleTag role={campaign.role} />
      {sessionAt && (
        <span className="inline-flex items-center gap-1.5 min-h-6 px-2 [font:600_var(--text-xs)/1.35_var(--font-sans)] text-text bg-raised border border-line-strong rounded-sm [&_svg]:size-4">
          <IconCalendar aria-hidden="true" />
          Próxima sessão: {sessionLabel(sessionAt)}
        </span>
      )}
    </span>
  );
  return (
    <CampaignBanner campaign={campaign} heading="h2" tag={tags}>
      <BannerActions>
        <TableLink
          campaign={campaign}
          tone="primary"
          openLabel={campaign.tabletopUpdatedAt ? "Continuar a mesa" : undefined}
        />
        <Link to={`/campanhas/${campaign.id}`} className={buttonClass("secondary")}>
          Ver a campanha
        </Link>
        <CampaignOptions campaign={campaign} canLeave={campaign.role === "player"} />
      </BannerActions>
      <div className="flex items-center gap-2 mt-2 [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
        {players.length > 0 && (
          <span className="flex [&_[data-profile-avatar]]:[--size:34px] [&_[data-profile-avatar]:not(:first-child)]:-ml-2">
            {players.slice(0, FACES).map(({ userId, displayName, avatarUrl }) => (
              <Avatar key={userId} name={displayName ?? "Sem nome"} url={avatarUrl} size="md" />
            ))}
          </span>
        )}
        <span>{line.filter(Boolean).join(" · ")}</span>
      </div>
    </CampaignBanner>
  );
}
