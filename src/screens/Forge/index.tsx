import { PageHeader } from "@/components/PageHeader";
import { ForgeCreateButton } from "@/components/forge/ForgeCreateButton";
import { ForgeManager } from "@/components/forge/ForgePanel";
import { forgePath } from "@/api/forge";
import { useCampaignRoute } from "@/screens/Campaign";
import { ForgePlayerNotice } from "./components/ForgePlayerNotice";
import { ForgeTabs } from "./components/ForgeTabs";
import styles from "@/styles/forge.module.scss";

/** The campaign's forge, where the master prepares the papers players read at the table. */
export function ForgePage() {
  const { campaign, fallback } = useCampaignRoute();
  if (!campaign) return fallback;
  if (campaign.role !== "master") return <ForgePlayerNotice campaign={campaign} />;

  return (
    <>
      <PageHeader title="Forja" actions={<ForgeCreateButton campaignId={campaign.id} />}>
        <ForgeTabs campaignId={campaign.id} current="documentos" />
      </PageHeader>
      <div className={styles.forgePage}>
        <ForgeManager path={forgePath({ campaignId: campaign.id })} onDesk />
      </div>
    </>
  );
}
