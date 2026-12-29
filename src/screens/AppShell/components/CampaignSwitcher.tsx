import { Menu } from "@base-ui/react/menu";
import { IconChevronDown } from "@tabler/icons-react";
import { useNavigate } from "react-router";
import { CampaignArt } from "@/components/CampaignArt";
import { MenuChoice, MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { useCampaigns } from "@/hooks/campaigns/queries";
import type { Campaign } from "@/types/campaigns";
import { ShellNoteLabel } from "./ShellNoteLabel";

interface CampaignSwitcherProps {
  campaign: Campaign;
  onClose: () => void;
  onPick?: () => void;
}

export function CampaignMenu({ campaign, onClose, onPick }: CampaignSwitcherProps) {
  const navigate = useNavigate();
  const campaigns = useCampaigns().data ?? [campaign];
  const open = (path: string) => {
    onPick?.();
    void navigate(path);
  };
  const close = () => {
    onPick?.();
    onClose();
  };
  return (
    <MenuPopup align="start" sideOffset={8}>
      <Menu.RadioGroup value={campaign.id} onValueChange={(id) => open(`/campanhas/${id}`)}>
        {campaigns.map(({ id, name }) => (
          <MenuChoice key={id} value={id}>
            <span className="truncate max-w-[320px]">{name}</span>
          </MenuChoice>
        ))}
      </Menu.RadioGroup>
      <MenuSeparator />
      <MenuItem onClick={() => open("/campanhas")}>Todas as campanhas</MenuItem>
      <MenuItem onClick={close}>Fechar campanha</MenuItem>
    </MenuPopup>
  );
}

export function CampaignSwitcher(props: CampaignSwitcherProps) {
  const { campaign } = props;
  return (
    <Menu.Root>
      <Menu.Trigger
        className="flex flex-none items-center gap-2.5 w-full min-h-14 py-[7px] pr-2.5 pl-2 text-text text-left bg-raised border border-line-strong rounded-md cursor-pointer hover:bg-hover-raised hover:border-muted [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2 md:in-data-collapsed:justify-center md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-px"
        aria-label={`${campaign.name}, campanha aberta. Trocar de campanha`}
      >
        <CampaignArt
          campaign={campaign}
          className="size-10 border border-line-strong rounded-sm md:in-data-collapsed:border-0"
        />
        <span className="grid flex-1 gap-px min-w-0 md:in-data-collapsed:hidden">
          <span className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
            campanha aberta
          </span>
          <span className="truncate [font:700_var(--text-md)/1.35_var(--font-sans)]">
            {campaign.name}
          </span>
        </span>
        <ShellNoteLabel className="not-in-data-collapsed:hidden">{campaign.name}</ShellNoteLabel>
        <IconChevronDown
          className="flex-none size-4.5 text-muted md:in-data-collapsed:hidden"
          aria-hidden="true"
        />
      </Menu.Trigger>
      <CampaignMenu {...props} />
    </Menu.Root>
  );
}
