import { IconArrowLeft, IconX } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import type { Campaign } from "@/types/campaigns";
import styles from "@/styles/pages.module.scss";

interface NavBarProps {
  campaign: Campaign;
  page: string | null;
  onClose: () => void;
}

export function navBarTitle(campaign: Campaign, page: string | null) {
  return page ?? campaign.name;
}

export function NavBar({ campaign, page, onClose }: NavBarProps) {
  const backTo = page ? `/campanhas/${campaign.id}` : "/campanhas";
  return (
    <div className={styles.appShellNavBar}>
      <div className={styles.appShellHeading}>
        <Link to={backTo} className={styles.appShellBack} aria-label="Voltar">
          <IconArrowLeft aria-hidden="true" />
        </Link>
        <div className={styles.appShellHeadingText}>
          <p className={styles.appShellPageTitle}>{navBarTitle(campaign, page)}</p>
          {page && <p className={styles.appShellPageCampaign}>{campaign.name}</p>}
        </div>
      </div>
      <Button className={styles.appShellLeave} aria-label="Sair da campanha" onClick={onClose}>
        <IconX aria-hidden="true" />
        Sair<span className={styles.appShellLeaveLong}> da campanha</span>
      </Button>
    </div>
  );
}
