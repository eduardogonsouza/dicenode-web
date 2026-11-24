import { Link } from "react-router";
import { IconFolder } from "@tabler/icons-react";
import { EmptyState } from "@/components/EmptyState";
import type { UserProfile } from "@/types/profile";
import { plural } from "@/utils/format";
import styles from "@/styles/profile.module.scss";

type ProfileCampaign = NonNullable<UserProfile["campaigns"]>[number];

function CampaignRow({ campaign }: { campaign: ProfileCampaign }) {
  const master = campaign.role === "master";
  const content = (
    <>
      <span className={styles.profileCampaignName}>{campaign.name}</span>
      <span className={styles.profileCampaignPlayers}>
        {plural(campaign.players, "jogador", "jogadores")}
      </span>
      <span className={styles.profileRole} data-master={master || undefined}>
        {master ? "Mestre" : "Jogador(a)"}
      </span>
    </>
  );
  return campaign.shared ? (
    <Link to={`/campanhas/${campaign.id}`} className={styles.profileCampaign}>
      {content}
    </Link>
  ) : (
    <div className={styles.profileCampaign}>{content}</div>
  );
}

export function CampaignsTab({ campaigns }: { campaigns: ProfileCampaign[] }) {
  if (campaigns.length === 0) {
    return <EmptyState bare icon={IconFolder} title="Nenhuma campanha ainda" />;
  }
  return (
    <ul className={styles.profileCampaigns}>
      {campaigns.map((campaign) => (
        <li key={campaign.id}>
          <CampaignRow campaign={campaign} />
        </li>
      ))}
    </ul>
  );
}
