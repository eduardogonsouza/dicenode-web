import { Menu } from "@base-ui/react/menu";
import { useNavigate } from "react-router";
import { useCampaigns } from "@/hooks/campaigns/queries";
import type { Campaign } from "@/types/campaigns";
import { initialsOf } from "@/utils/shell/campaignNav";
import styles from "@/styles/pages.module.scss";

interface CampaignSwitcherProps {
  campaign: Campaign;
  onClose: () => void;
}

export function CampaignSwitcher({ campaign, onClose }: CampaignSwitcherProps) {
  const navigate = useNavigate();
  const others = (useCampaigns().data ?? []).filter(({ id }) => id !== campaign.id);

  return (
    <Menu.Root>
      <Menu.Trigger
        className={`${styles.appShellNote} ${styles.appShellCampaignNote}`}
        aria-label={`Campanha aberta: ${campaign.name}`}
      >
        <span className={styles.appShellCampaignInitials} aria-hidden="true">
          {initialsOf(campaign.name)}
        </span>
        <span className={styles.appShellCampaignKicker}>campanha aberta</span>
        <span className={styles.appShellLabel}>{campaign.name}</span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="start" sideOffset={8}>
          <Menu.Popup className={styles.appShellCampaignMenu}>
            {others.map((other) => (
              <Menu.Item
                key={other.id}
                className={styles.appShellCampaignItem}
                onClick={() => void navigate(`/campanhas/${other.id}`)}
              >
                Trocar para {other.name}
              </Menu.Item>
            ))}
            {others.length > 0 && <Menu.Separator className={styles.appShellCampaignSeparator} />}
            <Menu.Item
              className={styles.appShellCampaignItem}
              onClick={() => void navigate("/campanhas")}
            >
              Todas as campanhas
            </Menu.Item>
            <Menu.Item className={styles.appShellCampaignItem} onClick={onClose}>
              Fechar campanha
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
