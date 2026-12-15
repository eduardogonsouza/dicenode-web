import { IconArrowLeft, IconX } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import type { Campaign } from "@/types/campaigns";
import styles from "@/styles/pages.module.scss";

interface NavBarProps {
  campaign: Campaign;
  page: string;
  hint?: string;
  overview: boolean;
  onClose: () => void;
}

export function NavBar({ campaign, page, hint, overview, onClose }: NavBarProps) {
  return (
    <div className={`${styles.appShellNavBar} max-md:flex-nowrap max-md:gap-3 max-md:mb-4`}>
      <div className={`${styles.appShellHeading} max-md:flex-1 max-md:gap-2.5`}>
        {!overview && (
          <Link
            to={`/campanhas/${campaign.id}`}
            className={styles.appShellBack}
            aria-label="Voltar para a Visão geral"
          >
            <IconArrowLeft aria-hidden="true" />
          </Link>
        )}
        <div className={styles.appShellHeadingText}>
          <p className={`${styles.appShellPageTitle} max-md:text-[22px]`}>{page}</p>
          <p className={styles.appShellPageCampaign}>{campaign.name}</p>
          {hint && <p className={styles.appShellPageHint}>{hint}</p>}
        </div>
      </div>
      <Button
        className={`${styles.appShellLeave} max-md:min-h-11 max-md:px-2.5 max-md:py-0 max-md:gap-1.5 max-md:text-[12px] max-md:[&_svg]:size-3.5`}
        aria-label="Fechar campanha"
        onClick={onClose}
      >
        <IconX aria-hidden="true" />
        <span>
          Fechar<span className="max-md:hidden"> campanha</span>
        </span>
      </Button>
    </div>
  );
}
