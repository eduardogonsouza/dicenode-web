import { IconBooks, IconPlus } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import type { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import { systemOf, type SystemSlug } from "@/utils/systems/systems";

export function OnlyInCampaign({ system }: { system: SystemSlug }) {
  return (
    <EmptyState
      icon={IconBooks}
      title="Este catálogo fica dentro da campanha"
      actions={
        <Link to="/campanhas" className={buttonClass("primary")}>
          Ver as campanhas
        </Link>
      }
    >
      No sistema {systemOf(system)?.name}, o Catálogo mostra o que o mestre criou. Abra uma campanha
      para ver o dela.
    </EmptyState>
  );
}

interface NothingCreatedProps {
  title: string;
  homebrew: ReturnType<typeof useCatalogHomebrew>;
}

export function NothingCreated({ title, homebrew }: NothingCreatedProps) {
  const { listKind, creating, create } = homebrew;
  return (
    <EmptyState
      icon={IconBooks}
      title={title}
      actions={
        listKind && (
          <Button tone="primary" disabled={creating} onClick={() => create(listKind)}>
            <IconPlus aria-hidden="true" />
            Criar o primeiro
          </Button>
        )
      }
    >
      {listKind && "O que você criar no Homebrew aparece aqui."}
    </EmptyState>
  );
}
