import { Link } from "react-router";
import { IconFolder } from "@tabler/icons-react";
import { EmptyState } from "@/components/EmptyState";
import type { UserProfile } from "@/types/profile";
import { plural } from "@/utils/format";

const PROFILE_CAMPAIGN_NAME = "[font:700_var(--text-control)/1.3_var(--font-sans)]";

const PROFILE_CAMPAIGN_PLAYERS = "[font:400_var(--text-md)/1.3_var(--font-sans)] text-muted";

const PROFILE_ROLE =
  "ml-auto py-[3px] px-2 [font:600_var(--text-xs)/1.3_var(--font-sans)] border border-solid border-line rounded-sm data-master:text-text data-master:bg-raised data-master:border-line-strong";

const PROFILE_CAMPAIGN =
  "flex flex-wrap gap-[6px_14px] items-center py-2.5 px-3 bg-bg border border-solid border-line rounded-md [@media(hover:hover)]:[&:is(a):hover]:bg-hover";

const PROFILE_CAMPAIGNS = "grid gap-1.5";

type ProfileCampaign = NonNullable<UserProfile["campaigns"]>[number];

function CampaignRow({ campaign }: { campaign: ProfileCampaign }) {
  const master = campaign.role === "master";
  const content = (
    <>
      <span className={PROFILE_CAMPAIGN_NAME}>{campaign.name}</span>
      <span className={PROFILE_CAMPAIGN_PLAYERS}>
        {plural(campaign.players, "jogador", "jogadores")}
      </span>
      <span className={PROFILE_ROLE} data-master={master || undefined}>
        {master ? "Mestre" : "Jogador(a)"}
      </span>
    </>
  );
  return campaign.shared ? (
    <Link to={`/campanhas/${campaign.id}`} className={PROFILE_CAMPAIGN}>
      {content}
    </Link>
  ) : (
    <div className={PROFILE_CAMPAIGN}>{content}</div>
  );
}

export function CampaignsTab({ campaigns }: { campaigns: ProfileCampaign[] }) {
  if (campaigns.length === 0) {
    return <EmptyState bare icon={IconFolder} title="Nenhuma campanha ainda" />;
  }
  return (
    <ul className={PROFILE_CAMPAIGNS}>
      {campaigns.map((campaign) => (
        <li key={campaign.id}>
          <CampaignRow campaign={campaign} />
        </li>
      ))}
    </ul>
  );
}
