import { Link } from "react-router";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { textButtonClass } from "@/components/TextButton";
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
          Os documentos da forja aparecem dentro da mesa: na tela dos jogadores, toque no cubo.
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

  return (
    <>
      <PageHeader title="Forja" />
      <div className={styles.forgePage}>
        <ForgeManager
          path={forgePath({ campaignId: campaign.id })}
          intro="Mapas, cartas, pistas e regras da casa desta campanha. Você prepara aqui; os jogadores leem dentro da mesa."
        />
      </div>
    </>
  );
}
