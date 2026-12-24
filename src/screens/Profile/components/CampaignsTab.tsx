import { Link } from "react-router";
import { IconFolder } from "@tabler/icons-react";
import { EmptyState } from "@/components/EmptyState";
import type { UserProfile } from "@/types/profile";
import { plural } from "@/utils/format";
import type { ComponentProps, ElementType } from "react";

type ProfileCampaign = NonNullable<UserProfile["campaigns"]>[number];

function CampaignRow({ campaign }: { campaign: ProfileCampaign }) {
  const master = campaign.role === "master";
  const content = (
    <>
      <span className="[font:700_var(--text-control)/1.3_var(--font-sans)]">{campaign.name}</span>
      <span className="[font:400_var(--text-md)/1.3_var(--font-sans)] text-muted">
        {plural(campaign.players, "jogador", "jogadores")}
      </span>
      <span
        className="ml-auto py-[3px] px-2 [font:600_var(--text-xs)/1.3_var(--font-sans)] border border-solid border-line rounded-sm data-master:text-text data-master:bg-raised data-master:border-line-strong"
        data-master={master || undefined}
      >
        {master ? "Mestre" : "Jogador(a)"}
      </span>
    </>
  );
  return campaign.shared ? (
    <ProfileCampaignBox as={Link} to={`/campanhas/${campaign.id}`}>
      {content}
    </ProfileCampaignBox>
  ) : (
    <ProfileCampaignBox>{content}</ProfileCampaignBox>
  );
}

export function CampaignsTab({ campaigns }: { campaigns: ProfileCampaign[] }) {
  if (campaigns.length === 0) {
    return <EmptyState bare icon={IconFolder} title="Nenhuma campanha ainda" />;
  }
  return (
    <ul className="grid gap-1.5">
      {campaigns.map((campaign) => (
        <li key={campaign.id}>
          <CampaignRow campaign={campaign} />
        </li>
      ))}
    </ul>
  );
}

function ProfileCampaignBox<T extends ElementType = "div">({
  as,
  ...props
}: { as?: T } & ComponentProps<T>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag
      className="flex flex-wrap gap-[6px_14px] items-center py-2.5 px-3 bg-bg border border-solid border-line rounded-md [@media(hover:hover)]:[&:is(a):hover]:bg-hover"
      {...props}
    />
  );
}
