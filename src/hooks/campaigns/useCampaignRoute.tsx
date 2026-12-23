import { Link, useParams } from "react-router";
import { describeError } from "@/api/describeError";
import { buttonClass } from "@/components/Button";
import { LoadingBlocks } from "@/components/LoadingBlocks";
import { Notice } from "@/components/Notice";
import { useCampaign } from "@/hooks/campaigns/queries";

function CampaignMissing() {
  return (
    <Notice
      tone="status"
      actions={
        <Link to="/campanhas" className={buttonClass("secondary")}>
          Todas as campanhas
        </Link>
      }
    >
      Essa campanha não está na sua gaveta: ela pode ter ido para a lixeira ou você saiu dela.
    </Notice>
  );
}

export function useCampaignRoute() {
  const { campaignId = "" } = useParams();
  const { campaign, query } = useCampaign(campaignId);
  const fallback = query.isPending ? (
    <LoadingBlocks label="Abrindo a campanha…" />
  ) : query.isError ? (
    <Notice tone="alert" onRetry={() => void query.refetch()}>
      {describeError(query.error)}
    </Notice>
  ) : (
    <CampaignMissing />
  );
  return { campaign, fallback };
}
