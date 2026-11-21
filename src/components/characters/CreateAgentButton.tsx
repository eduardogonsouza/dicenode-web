import { IconFileImport, IconPlus, IconWand } from "@tabler/icons-react";
import { Link, useNavigate } from "react-router";
import { buttonClass } from "@/components/Button";
import { SplitButton } from "@/components/SplitButton";
import { withCampaign } from "@/utils/campaigns/scope";

interface CreateAgentButtonProps {
  campaignId: string | null;
  label: string;
  onImport: () => void;
}

export function CreateAgentButton({ campaignId, label, onImport }: CreateAgentButtonProps) {
  const navigate = useNavigate();
  const wizard = withCampaign("/fichas/nova", campaignId);
  return (
    <SplitButton
      menuLabel="Outras formas de criar o agente"
      options={[
        {
          label: "Montar do zero",
          description: "Passo a passo: origem, classe, atributos e perícias.",
          icon: IconWand,
          onSelect: () => void navigate(wizard),
        },
        {
          label: "Importar do C.R.I.S.",
          description: "Cole o link de uma ficha pública. Você confere tudo antes de criar.",
          icon: IconFileImport,
          onSelect: onImport,
        },
      ]}
    >
      <Link to={wizard} className={buttonClass("ink")}>
        <IconPlus aria-hidden="true" />
        {label}
      </Link>
    </SplitButton>
  );
}
