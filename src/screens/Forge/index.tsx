import { Link } from "react-router";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { textButtonClass } from "@/components/TextButton";
import { ForgeCreateButton } from "@/components/forge/ForgeCreateButton";
import { ForgeManager } from "@/components/forge/ForgePanel";
import { forgePath } from "@/api/forge";
import { useCampaignRoute } from "@/screens/Campaign";
import styles from "@/styles/forge.module.scss";

/** The campaign's forge, where the master prepares the papers players read at the table. */
export function ForgePage() {
  const { campaign, fallback } = useCampaignRoute();
  if (!campaign) return fallback;

  if (campaign.role !== "master") {
    return (
      <>
        <PageHeader title="Forja" />
        <Notice tone="status">
          Os documentos da forja aparecem dentro da mesa: na tela dos jogadores, toque no botão da
          forja, no alto da tela.
          {campaign.tabletopId && (
            <>
              {" "}
              <Link to={`/mesa/${campaign.tabletopId}/jogadores`} className={textButtonClass()}>
                Abrir a tela dos jogadores
              </Link>
            </>
          )}
        </Notice>
      </>
    );
  }

  const path = forgePath({ campaignId: campaign.id });
  return (
    <>
      <PageHeader title="Forja" actions={<ForgeCreateButton path={path} />} />
      <div className={styles.forgePage}>
        <ForgeManager path={path} onDesk />
      </div>
    </>
  );
}
