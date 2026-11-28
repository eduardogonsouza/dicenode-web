import { IconPlus } from "@tabler/icons-react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { forgeTemplatesPath } from "@/utils/forge/templates";

interface ForgeCreateButtonProps {
  campaignId: string;
  newTab?: boolean;
}

export function ForgeCreateButton({ campaignId, newTab = false }: ForgeCreateButtonProps) {
  return (
    <Link
      to={forgeTemplatesPath(campaignId)}
      className={buttonClass("primary")}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener" : undefined}
    >
      <IconPlus aria-hidden="true" />
      Criar novo
    </Link>
  );
}
