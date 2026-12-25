import { IconFolder } from "@tabler/icons-react";
import { Link } from "react-router";
import { CampaignArt } from "@/components/CampaignArt";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { RoleTag } from "@/components/RoleTag";
import { useCampaigns } from "@/hooks/campaigns/queries";
import type { UserProfile } from "@/types/profile";

type ProfileCampaign = NonNullable<UserProfile["campaigns"]>[number];

interface CampaignRowProps {
  campaign: ProfileCampaign;
  coverUrl: string | undefined;
  own: boolean;
}

function CampaignRow({ campaign, coverUrl, own }: CampaignRowProps) {
  const label = own ? undefined : campaign.role === "master" ? "Mestra" : "Joga";
  const content = (
    <>
      <CampaignArt
        campaign={{ name: campaign.name, coverUrl }}
        className="w-[92px] h-[58px] border border-line-strong rounded-sm"
      />
      <span className="grid flex-1 justify-items-start gap-[5px] min-w-0">
        <strong className="font-bold wrap-anywhere">{campaign.name}</strong>
        <RoleTag role={campaign.role} label={label} />
      </span>
    </>
  );
  return campaign.shared ? (
    <Link
      to={`/campanhas/${campaign.id}`}
      className="flex items-center gap-3.5 p-2 [font:400_var(--text-md)/1.45_var(--font-sans)] text-text no-underline rounded-md transition-colors duration-(--duration-state) ease-(--ease-out) hover:bg-hover"
    >
      {content}
    </Link>
  ) : (
    <div className="flex items-center gap-3.5 p-2 [font:400_var(--text-md)/1.45_var(--font-sans)]">
      {content}
    </div>
  );
}

export function CampaignsTab({ campaigns, own }: { campaigns: ProfileCampaign[]; own: boolean }) {
  const known = useCampaigns().data ?? [];
  return (
    <Card label="Campanhas" title="Campanhas">
      {campaigns.length === 0 ? (
        <EmptyState bare icon={IconFolder} title="Nenhuma campanha ainda" />
      ) : (
        <ul className="grid gap-1 -mx-2 my-0 p-0 list-none">
          {campaigns.map((campaign) => (
            <li key={campaign.id}>
              <CampaignRow
                campaign={campaign}
                coverUrl={known.find(({ id }) => id === campaign.id)?.coverUrl}
                own={own}
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
