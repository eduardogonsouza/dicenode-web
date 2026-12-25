import { Link, useNavigate } from "react-router";
import { BrowseCard } from "@/components/BrowseCard";
import { BrowseActions } from "@/components/BrowseParts";
import { CampaignArt } from "@/components/CampaignArt";
import { CampaignOptions } from "@/components/CampaignOptions";
import { RoleTag } from "@/components/RoleTag";
import { TableLink } from "@/components/TableLink";
import { formatDate, formatRelative } from "@/utils/format";
import { lastActivity, ROLE_LINE, tableFact } from "@/utils/campaigns/campaignBrowse";
import { sessionLabel, upcomingSession } from "@/utils/campaigns/session";
import type { BrowseView } from "@/types/browse";
import type { Campaign } from "@/types/campaigns";

interface CampaignCardProps {
  campaign: Campaign;
  view: BrowseView;
}

export function CampaignCard({ campaign, view }: CampaignCardProps) {
  const navigate = useNavigate();
  const page = `/campanhas/${campaign.id}`;
  const role = ROLE_LINE[campaign.role];
  const activity = {
    label: "Última atividade",
    value: formatRelative(new Date(lastActivity(campaign)).toISOString()),
  };
  const sessionAt = upcomingSession(campaign.nextSessionAt);
  const session = sessionAt && { label: "Próxima sessão", value: sessionLabel(sessionAt) };
  const options = (
    <CampaignOptions
      campaign={campaign}
      canLeave={campaign.role === "player"}
      before={[{ label: "Ver membros", onSelect: () => void navigate(`${page}/membros`) }]}
    />
  );

  if (view === "grid") {
    const fact = session || activity;
    return (
      <li className="relative grid grid-rows-[auto_1fr] min-w-0 overflow-hidden bg-surface border border-line rounded-lg [transition:border-color_var(--duration-state)_var(--ease-out)] hover:border-line-strong">
        <Link
          to={page}
          className="block focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:-outline-offset-2"
          tabIndex={-1}
          aria-hidden="true"
        >
          <CampaignArt
            campaign={campaign}
            className="w-full aspect-[16/8] border-b border-line [--art-letters:var(--text-empty)]"
          />
        </Link>
        <RoleTag role={campaign.role} className="absolute top-2 right-2 shadow-sm" />
        <div className="grid content-between gap-3 min-w-0 p-3">
          <div className="min-w-0">
            <h3 className="m-0 mb-[3px] [font:700_var(--text-control)/1.3_var(--font-sans)] wrap-anywhere">
              <Link
                to={page}
                className="text-text no-underline rounded-xs hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2"
              >
                {campaign.name}
              </Link>
            </h3>
            {campaign.description && (
              <p className="m-0 line-clamp-2 [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted wrap-anywhere">
                {campaign.description}
              </p>
            )}
          </div>
          <p className="grid gap-px m-0 [font:600_var(--text-md)/1.35_var(--font-sans)]">
            <small className="text-[length:var(--text-xs)] text-muted">{fact.label}</small>
            {fact.value}
          </p>
          <div
            className="flex items-center gap-2 [&>a]:flex-1"
            role="group"
            aria-label={`Ações de ${campaign.name}`}
          >
            <TableLink campaign={campaign} />
            {options}
          </div>
        </div>
      </li>
    );
  }

  return (
    <li>
      <BrowseCard
        view={view}
        wide
        name={campaign.name}
        nameTo={page}
        description={campaign.description}
        imageUrl={campaign.coverUrl}
        seal={role}
        facts={[
          ...(session ? [session] : []),
          { label: "Papel", value: role },
          { label: "Mesa", value: tableFact(campaign), dim: !campaign.tabletopUpdatedAt },
          activity,
          { label: "Criada", value: formatDate(campaign.createdAt) },
        ]}
        gridFacts={[]}
        actions={
          <>
            <Link
              to={page}
              className="absolute inset-0"
              data-browse-surface=""
              tabIndex={-1}
              aria-hidden="true"
            />
            <BrowseActions data-view={view} role="group" aria-label={`Ações de ${campaign.name}`}>
              <span className="flex items-center gap-2 [&>a]:min-h-11">
                <TableLink campaign={campaign} />
                {options}
              </span>
            </BrowseActions>
          </>
        }
      />
    </li>
  );
}
