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
        className={`${styles.appShellNote} md:in-data-collapsed:justify-center md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0 ${styles.appShellCampaignNote} md:in-data-collapsed:grid-cols-1 md:in-data-collapsed:place-items-center md:in-data-collapsed:[grid-template-areas:'initials'] md:in-data-collapsed:bg-transparent md:in-data-collapsed:border-transparent md:in-data-collapsed:hover:bg-hover md:in-data-collapsed:hover:border-muted`}
      >
        <span className={styles.appShellCampaignInitials} aria-hidden="true">
          {initialsOf(campaign.name)}
        </span>
        <span className={`${styles.appShellCampaignKicker} md:in-data-collapsed:hidden`}>
          campanha aberta
        </span>{" "}
        <span
          className={`${styles.appShellLabel} md:in-data-collapsed:absolute md:in-data-collapsed:top-1/2 md:in-data-collapsed:left-[calc(100%+12px)] md:in-data-collapsed:z-1 md:in-data-collapsed:px-[11px] md:in-data-collapsed:py-[7px] md:in-data-collapsed:[font:700_var(--text-md)/1_var(--font-sans)] md:in-data-collapsed:whitespace-nowrap md:in-data-collapsed:text-text md:in-data-collapsed:bg-surface md:in-data-collapsed:border md:in-data-collapsed:border-line-strong md:in-data-collapsed:rounded-sm md:in-data-collapsed:shadow-md md:in-data-collapsed:opacity-0 md:in-data-collapsed:pointer-events-none md:in-data-collapsed:[translate:-4px_-50%] md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:opacity-100 md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:[translate:0_-50%] md:in-data-collapsed:motion-safe:[transition:opacity_160ms_var(--ease-out),translate_200ms_var(--ease-out)]`}
        >
          {campaign.name}
        </span>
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
