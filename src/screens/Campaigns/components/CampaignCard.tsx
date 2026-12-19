import { IconPlayerPlay } from "@tabler/icons-react";
import { Link } from "react-router";
import { BrowseCard } from "@/components/BrowseCard";
import { buttonClass } from "@/components/Button";
import { formatDate, formatRelative } from "@/utils/format";
import { ROLE_LABEL, tableFact } from "@/utils/campaigns/campaignBrowse";
import type { BrowseView } from "@/types/browse";
import type { Campaign } from "@/types/campaigns";
import { BROWSE_ACTIONS, BROWSE_SURFACE } from "@/components/browseClasses";
interface CampaignCardProps {
  campaign: Campaign;
  view: BrowseView;
}
function TableAction({ campaign }: { campaign: Campaign }) {
  const page = `/campanhas/${campaign.id}`;
  if (!campaign.tabletopId) {
    return campaign.role === "master" ? (
      <Link to={page} className={buttonClass("secondary")}>
        Criar a mesa
      </Link>
    ) : null;
  }
  const master = campaign.role === "master";
  return (
    <Link
      to={master ? `/mesa/${campaign.tabletopId}` : `/mesa/${campaign.tabletopId}/jogadores`}
      className={buttonClass("secondary")}
    >
      <IconPlayerPlay aria-hidden="true" />
      {master ? "Abrir a mesa" : "Entrar na mesa"}
    </Link>
  );
}
export function CampaignCard({ campaign, view }: CampaignCardProps) {
  const role = ROLE_LABEL[campaign.role];
  const table = {
    label: "Mesa",
    value: tableFact(campaign),
    dim: !campaign.tabletopUpdatedAt,
  };
  const touched = {
    label: "Última atividade",
    value: formatRelative(campaign.updatedAt),
  };
  return (
    <li>
      <BrowseCard
        view={view}
        wide
        name={campaign.name}
        description={campaign.description}
        imageUrl={campaign.coverUrl}
        seal={role}
        facts={[
          {
            label: "Papel",
            value: role,
          },
          table,
          touched,
          {
            label: "Criada",
            value: formatDate(campaign.createdAt),
          },
        ]}
        gridFacts={[table, touched]}
        actions={
          <>
            <Link
              to={`/campanhas/${campaign.id}`}
              className={BROWSE_SURFACE}
              data-browse-surface=""
              tabIndex={-1}
              aria-hidden="true"
            />
            <span
              className={BROWSE_ACTIONS}
              data-view={view}
              role="group"
              aria-label={`Ações de ${campaign.name}`}
            >
              <TableAction campaign={campaign} />
              <Link
                data-members-link=""
                to={"/campanhas/" + campaign.id + "/membros"}
                className={buttonClass("ghost")}
              >
                Membros
              </Link>
              <Link to={`/campanhas/${campaign.id}`} className={buttonClass("ghost")}>
                Ver campanha
              </Link>
            </span>
          </>
        }
      />
    </li>
  );
}
