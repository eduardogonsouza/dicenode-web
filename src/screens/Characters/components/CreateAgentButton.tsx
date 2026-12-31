import { IconDownload, IconPlus } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { withCampaign } from "@/utils/campaigns/scope";

interface CreateAgentButtonProps {
  campaignId: string | null;
  onImport?: () => void;
}

export function CreateAgentButton({ campaignId, onImport }: CreateAgentButtonProps) {
  return (
    <>
      {onImport && (
        <Button onClick={onImport}>
          <IconDownload aria-hidden="true" />
          Importar ficha
        </Button>
      )}
      <Link to={withCampaign("/fichas/nova", campaignId)} className={buttonClass("primary")}>
        <IconPlus aria-hidden="true" />
        Criar agente
      </Link>
    </>
  );
}
