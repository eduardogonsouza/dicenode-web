import { IconX } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import type { Campaign } from "@/types/campaigns";
import styles from "@/styles/pages.module.scss";

interface CampaignBarProps {
  campaign: Campaign;
  page: string | null;
  onClose: () => void;
}

export function CampaignBar({ campaign, page, onClose }: CampaignBarProps) {
  return (
    <div className={styles.appShellCampaignBar}>
      <nav aria-label="Você está em">
        <ol className={styles.appShellCrumbs}>
          <li>
            <Link to="/campanhas">Campanhas</Link>
          </li>
          <li>
            {page ? (
              <Link to={`/campanhas/${campaign.id}`}>{campaign.name}</Link>
            ) : (
              <span aria-current="page">{campaign.name}</span>
            )}
          </li>
          {page && (
            <li>
              <span aria-current="page">{page}</span>
            </li>
          )}
        </ol>
      </nav>
      <Button className={styles.appShellLeave} aria-label="Sair da campanha" onClick={onClose}>
        <IconX aria-hidden="true" />
        Sair<span className={styles.appShellLeaveLong}> da campanha</span>
      </Button>
    </div>
  );
}
