import { Link } from "react-router";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { textButtonClass } from "@/components/TextButton";
import type { Campaign } from "@/types/campaigns";

export function ForgePlayerNotice({ campaign }: { campaign: Campaign }) {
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
