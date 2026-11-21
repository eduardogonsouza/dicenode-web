import { PageHeader } from "@/components/PageHeader";
import { ForgeCreateButton } from "@/components/forge/ForgeCreateButton";
import { ForgeManager } from "@/components/forge/ForgePanel";
import { forgePath } from "@/api/forge";
import { useCampaignRoute } from "@/screens/Campaign";
import { ForgePlayerNotice } from "./components/ForgePlayerNotice";
import { ForgeTabs } from "./components/ForgeTabs";
import styles from "@/styles/forge.module.scss";

export function ForgePage() {
  const { campaign, fallback } = useCampaignRoute();
  if (!campaign) return fallback;
  if (campaign.role !== "master") return <ForgePlayerNotice campaign={campaign} />;

  return (
    <>
      <PageHeader title="Forja">
        <ForgeTabs campaignId={campaign.id} current="documentos" />
      </PageHeader>
      <div className={styles.forgePage}>
        <ForgeManager path={forgePath({ campaignId: campaign.id })} onDesk />
      </div>
    </>
  );
}
