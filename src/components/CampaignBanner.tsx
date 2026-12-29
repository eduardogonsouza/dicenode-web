import type { ReactNode } from "react";
import { CampaignArt } from "@/components/CampaignArt";
import type { Campaign } from "@/types/campaigns";

interface CampaignBannerProps {
  campaign: Campaign;
  heading: "h1" | "h2";
  short?: boolean;
  tag?: ReactNode;
  children: ReactNode;
}

export function CampaignBanner({
  campaign,
  heading: Heading,
  short,
  tag,
  children,
}: CampaignBannerProps) {
  return (
    <section
      className="relative isolate overflow-hidden mb-5 md:mb-6 pt-[140px] md:not-data-short:pt-[200px] md:data-short:pt-[120px] bg-surface border border-line rounded-lg"
      aria-label={campaign.name}
      data-short={short || undefined}
    >
      <CampaignArt
        campaign={campaign}
        className="absolute inset-x-0 top-0 -z-1 h-[140px] has-[img]:h-full md:h-[200px] md:in-data-short:h-[120px] [--art-letters:var(--text-empty)]"
      />
      <span
        className="absolute inset-0 -z-1 [background:linear-gradient(transparent,color-mix(in_srgb,var(--bg)_85%,transparent)_40%,color-mix(in_srgb,var(--bg)_96%,transparent)_64%)]"
        aria-hidden="true"
      />
      <div className="grid justify-items-start gap-2 md:gap-2.5 pt-[18px] px-4 pb-[18px] md:pt-6 md:px-7 md:pb-[26px]">
        {tag}
        <Heading className="m-0 [font:800_var(--text-nav-title)/1.05_var(--font-sans)] md:text-[length:var(--text-empty)] tracking-[-0.02em] text-text text-balance wrap-anywhere">
          {campaign.name}
        </Heading>
        {campaign.description && (
          <p className="m-0 max-w-[46ch] [font:400_var(--text-lg)/1.5_var(--font-sans)] text-text text-pretty wrap-anywhere">
            {campaign.description}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}

export function BannerActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 w-full mt-2 max-md:[&>:first-child]:min-w-full max-md:[&>:not([aria-haspopup=menu])]:flex-1 [&>:not([aria-haspopup=menu])]:min-h-11 [&>:not([aria-haspopup=menu])]:px-5 [&>:not([aria-haspopup=menu])]:text-[length:var(--text-lg)]">
      {children}
    </div>
  );
}
