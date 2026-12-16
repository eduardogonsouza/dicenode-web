import { Menu } from "@base-ui/react/menu";
import { useNavigate } from "react-router";
import { MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { useCampaigns } from "@/hooks/campaigns/queries";
import type { Campaign } from "@/types/campaigns";
import { initials } from "@/utils/format";
import { SHELL_FOCUS, SHELL_NOTE_LABEL } from "../shellClasses";

const SWITCHER = [
  "relative flex-none grid grid-cols-[28px_minmax(0,1fr)] [grid-template-areas:'initials_kicker'_'initials_name'] gap-y-[11px] gap-x-2.5 items-center w-full min-h-12 mb-1 p-2",
  "[font:600_var(--text-lg)/1.2_var(--font-sans)] text-text text-left no-underline border rounded-md cursor-pointer",
  "[--switcher-fill:var(--raised)] [--switcher-line:var(--line)] bg-(--switcher-fill) border-(--switcher-line) hover:bg-hover hover:border-muted",
  "[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  SHELL_FOCUS,
  "md:in-data-collapsed:justify-center md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0 md:in-data-collapsed:grid-cols-1 md:in-data-collapsed:place-items-center md:in-data-collapsed:[grid-template-areas:'initials'] md:in-data-collapsed:[--switcher-fill:transparent] md:in-data-collapsed:[--switcher-line:transparent]",
].join(" ");

const SWITCHER_INITIALS =
  "grid [grid-area:initials] place-items-center size-7 [font:400_var(--text-sm)/1_var(--font-stencil)] bg-bg rounded-sm";

const SWITCHER_KICKER =
  "[grid-area:kicker] [font:700_var(--text-micro)/1_var(--font-sans)] text-muted md:in-data-collapsed:hidden";

const SWITCHER_NAME = `[grid-area:name] truncate [font:700_var(--text-md)/1.2_var(--font-sans)] ${SHELL_NOTE_LABEL}`;

interface CampaignSwitcherProps {
  campaign: Campaign;
  onClose: () => void;
}

export function CampaignSwitcher({ campaign, onClose }: CampaignSwitcherProps) {
  const navigate = useNavigate();
  const others = (useCampaigns().data ?? []).filter(({ id }) => id !== campaign.id);

  return (
    <Menu.Root>
      <Menu.Trigger className={SWITCHER}>
        <span className={SWITCHER_INITIALS} aria-hidden="true">
          {initials(campaign.name)}
        </span>
        <span className={SWITCHER_KICKER}>campanha aberta</span>{" "}
        <span className={SWITCHER_NAME}>{campaign.name}</span>
      </Menu.Trigger>
      <MenuPopup align="start" sideOffset={8}>
        {others.map((other) => (
          <MenuItem key={other.id} onClick={() => void navigate(`/campanhas/${other.id}`)}>
            Trocar para {other.name}
          </MenuItem>
        ))}
        {others.length > 0 && <MenuSeparator />}
        <MenuItem onClick={() => void navigate("/campanhas")}>Todas as campanhas</MenuItem>
        <MenuItem onClick={onClose}>Fechar campanha</MenuItem>
      </MenuPopup>
    </Menu.Root>
  );
}
