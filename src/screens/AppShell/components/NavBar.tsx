import { Menu } from "@base-ui/react/menu";
import { IconChevronDown } from "@tabler/icons-react";
import { CampaignArt } from "@/components/CampaignArt";
import type { Campaign } from "@/types/campaigns";
import { CampaignMenu } from "./CampaignSwitcher";

interface NavBarProps {
  campaign: Campaign;
  onClose: () => void;
}

export function NavBar({ campaign, onClose }: NavBarProps) {
  return (
    <div className="mb-1 md:hidden max-md:in-[:has([data-guide-page])]:hidden print:hidden">
      <Menu.Root>
        <Menu.Trigger
          className="flex items-center gap-2 max-w-full min-h-11 p-0 [font:600_var(--text-md)/1.35_var(--font-sans)] text-muted text-left bg-transparent border-0 rounded-sm cursor-pointer hover:text-text [transition:color_var(--duration-state)_var(--ease-out)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2"
          aria-label={`${campaign.name}, trocar de campanha`}
        >
          <CampaignArt
            campaign={campaign}
            className="w-9 h-7 border border-line-strong rounded-sm"
          />
          <span className="min-w-0 truncate">{campaign.name}</span>
          <IconChevronDown className="flex-none size-4.5" aria-hidden="true" />
        </Menu.Trigger>
        <CampaignMenu campaign={campaign} onClose={onClose} />
      </Menu.Root>
    </div>
  );
}
