import { Menu } from "@base-ui/react/menu";
import { IconChevronDown, IconMap2 } from "@tabler/icons-react";
import { Link, useNavigate } from "react-router";
import { buttonClass } from "@/components/Button";
import { MenuItem, MenuPopup } from "@/components/Menu";
import { ARRIVING_CREATURE } from "@/hooks/tabletop/useArrivingCreature";
import type { Campaign } from "@/types/campaigns";

const tablePath = (campaign: Campaign, tokenId: string) =>
  `/mesa/${campaign.tabletopId}?${ARRIVING_CREATURE}=${encodeURIComponent(tokenId)}`;

export function PlaceOnTable({
  tokenId,
  tables,
}: {
  tokenId: string;
  tables: readonly Campaign[];
}) {
  const navigate = useNavigate();
  const [only] = tables;
  if (!only) return null;
  if (tables.length === 1) {
    return (
      <Link to={tablePath(only, tokenId)} className={buttonClass("primary")}>
        <IconMap2 aria-hidden="true" />
        Pôr na mesa
      </Link>
    );
  }
  return (
    <Menu.Root>
      <Menu.Trigger className={buttonClass("primary")}>
        <IconMap2 aria-hidden="true" />
        Pôr na mesa
        <IconChevronDown aria-hidden="true" />
      </Menu.Trigger>
      <MenuPopup>
        {tables.map((campaign) => (
          <MenuItem key={campaign.id} onClick={() => void navigate(tablePath(campaign, tokenId))}>
            {campaign.name}
          </MenuItem>
        ))}
      </MenuPopup>
    </Menu.Root>
  );
}
