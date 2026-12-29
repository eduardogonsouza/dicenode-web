import { initials } from "@/utils/format";
import type { Campaign } from "@/types/campaigns";

interface CampaignArtProps {
  campaign: Pick<Campaign, "name" | "coverUrl">;
  className?: string;
}

export function CampaignArt({ campaign, className = "" }: CampaignArtProps) {
  return (
    <span
      className={`grid flex-none place-items-center overflow-hidden bg-bg [background-image:linear-gradient(#6f879326_1px,transparent_1px),linear-gradient(90deg,#6f879326_1px,transparent_1px)] bg-size-[22px_22px] ${className}`}
      aria-hidden="true"
    >
      {campaign.coverUrl ? (
        <img
          className="size-full min-h-0 object-cover"
          src={campaign.coverUrl}
          alt=""
          draggable={false}
        />
      ) : (
        <span className="[font-family:var(--font-stencil)] text-[length:var(--art-letters,var(--text-sm))] font-normal leading-none text-muted">
          {initials(campaign.name)}
        </span>
      )}
    </span>
  );
}
