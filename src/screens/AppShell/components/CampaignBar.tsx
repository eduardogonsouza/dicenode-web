import { IconX } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { Crumbs, type Crumb } from "@/components/Crumbs";
import type { Campaign } from "@/types/campaigns";
import styles from "@/styles/pages.module.scss";

interface CampaignBarProps {
  campaign: Campaign;
  page: string | null;
  onClose: () => void;
}

function campaignTrail(campaign: Campaign, page: string | null): Crumb[] {
  return [
    { label: "Campanhas", to: "/campanhas" },
    { label: campaign.name, to: `/campanhas/${campaign.id}` },
    ...(page ? [{ label: page }] : []),
  ];
}

export function CampaignBar({ campaign, page, onClose }: CampaignBarProps) {
  const trail = campaignTrail(campaign, page);
  return (
    <div className={styles.appShellCampaignBar}>
      <Crumbs items={trail} />
      <Button className={styles.appShellLeave} aria-label="Sair da campanha" onClick={onClose}>
        <IconX aria-hidden="true" />
        Sair<span className={styles.appShellLeaveLong}> da campanha</span>
      </Button>
    </div>
  );
}
