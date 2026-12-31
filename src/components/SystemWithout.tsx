import { IconBooksOff } from "@tabler/icons-react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import type { Campaign } from "@/types/campaigns";
import { systemOf } from "@/utils/systems/systems";

interface SystemWithoutProps {
  campaign: Campaign;
  part: "catálogo" | "homebrew";
}

export function SystemWithout({ campaign, part }: SystemWithoutProps) {
  return (
    <EmptyState
      icon={IconBooksOff}
      title={`Esta campanha não tem ${part}`}
      className="wrap-anywhere"
      actions={
        <Link to={`/campanhas/${campaign.id}`} className={buttonClass("primary")}>
          Voltar para a campanha
        </Link>
      }
    >
      {campaign.name} usa o sistema {systemOf(campaign.system)?.name ?? campaign.system}. Tudo o que
      os jogadores precisam fica na própria ficha.
    </EmptyState>
  );
}
