import { Link } from "react-router";
import { Notice } from "@/components/Notice";
import { textButtonClass } from "@/components/TextButton";

export function UnknownSystem({ campaignId }: { campaignId: string }) {
  return (
    <Notice
      tone="alert"
      actions={
        <Link to={`/campanhas/${campaignId}`} className={textButtonClass()}>
          Voltar para a campanha
        </Link>
      }
    >
      Esta campanha é de um sistema que esta versão do site não conhece.
    </Notice>
  );
}
