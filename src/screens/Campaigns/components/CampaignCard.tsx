import { Link, useNavigate } from "react-router";
import { BrowseCard } from "@/components/BrowseCard";
import { BrowseActions } from "@/components/BrowseParts";
import { CampaignOptions } from "@/components/CampaignOptions";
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
  const session = sessionAt ? [{ label: "Próxima sessão", value: sessionLabel(sessionAt) }] : [];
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
          ...session,
          { label: "Papel", value: role },
          { label: "Mesa", value: tableFact(campaign), dim: !campaign.tabletopUpdatedAt },
          activity,
          { label: "Criada", value: formatDate(campaign.createdAt) },
        ]}
        gridFacts={[...session, activity]}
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
              <span className="flex items-center gap-2 in-data-[view=grid]:w-full in-data-[view=grid]:[&>a]:flex-1 [&>a]:min-h-11">
                <TableLink campaign={campaign} />
                <span className="ml-auto">
                  <CampaignOptions
                    campaign={campaign}
                    canLeave={campaign.role === "player"}
                    before={[
                      { label: "Ver membros", onSelect: () => void navigate(`${page}/membros`) },
                    ]}
                  />
                </span>
              </span>
            </BrowseActions>
          </>
        }
      />
    </li>
  );
}
