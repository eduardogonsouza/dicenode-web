import { IconArrowLeft, IconX } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import type { Campaign } from "@/types/campaigns";

const NAV_BAR =
  "flex flex-wrap items-start justify-between gap-y-2.5 gap-x-5 mb-6 max-md:flex-nowrap max-md:gap-3 max-md:mb-4 max-md:in-[:has([data-guide-page])]:hidden print:hidden";

const HEADING = "flex items-start gap-3.5 min-w-0 max-md:flex-1 max-md:gap-2.5";

const BACK =
  "inline-grid flex-none place-items-center size-11 text-text border border-line rounded-md [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] [&_svg]:size-5 hover:bg-hover hover:border-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-3";

const HEADING_TEXT = "grid gap-0.5 min-w-0";

const PAGE_TITLE =
  "m-0 truncate [font:800_var(--text-nav-title)/1.1_var(--font-sans)] tracking-[-0.015em] text-text max-md:text-[length:var(--text-nav-title-sm)]";

const PAGE_CAMPAIGN = "m-0 truncate [font:500_var(--text-md)/1.3_var(--font-sans)] text-muted";

const PAGE_HINT =
  "max-w-[64ch] mt-2 mx-0 mb-0 [font:400_var(--text-md)/1.45_var(--font-sans)] text-muted";

const LEAVE =
  "flex-none max-md:min-h-11 max-md:px-2.5 max-md:py-0 max-md:gap-1.5 max-md:text-[length:var(--text-xs)] max-md:[&_svg]:size-3.5";

interface NavBarProps {
  campaign: Campaign;
  page: string;
  hint?: string;
  overview: boolean;
  onClose: () => void;
}

export function NavBar({ campaign, page, hint, overview, onClose }: NavBarProps) {
  return (
    <div className={NAV_BAR}>
      <div className={HEADING}>
        {!overview && (
          <Link
            to={`/campanhas/${campaign.id}`}
            className={BACK}
            aria-label="Voltar para a Visão geral"
          >
            <IconArrowLeft aria-hidden="true" />
          </Link>
        )}
        <div className={HEADING_TEXT}>
          <p className={PAGE_TITLE}>{page}</p>
          {!overview && <p className={PAGE_CAMPAIGN}>{campaign.name}</p>}
          {hint && <p className={PAGE_HINT}>{hint}</p>}
        </div>
      </div>
      <Button className={LEAVE} aria-label="Fechar campanha" onClick={onClose}>
        <IconX aria-hidden="true" />
        <span>
          Fechar<span className="max-md:hidden"> campanha</span>
        </span>
      </Button>
    </div>
  );
}
