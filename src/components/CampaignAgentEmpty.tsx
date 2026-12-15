import { useState } from "react";
import { IconUserPlus } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { CreateAgentButton } from "@/screens/Characters/components/CreateAgentButton";
import { ImportCrisDialog } from "@/screens/Characters/components/ImportCrisDialog";
import { EmptyState } from "@/components/EmptyState";
import { useAction } from "@/hooks/campaigns/queries";
import { describeError } from "@/api/describeError";
import { useSession } from "@/utils/session/store";
import type { Campaign } from "@/types/campaigns";
import { updateCharacter } from "@/api/characters";
import { characterKeys, useCharacters } from "@/hooks/characters/queries";
import sheet from "@/styles/components.module.scss";
import pages from "@/styles/pages.module.scss";

interface BringAgentDialogProps {
  campaign: Campaign;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function BringAgentDialog({ campaign, open, onOpenChange }: BringAgentDialogProps) {
  const characters = useCharacters(open);
  const myId = useSession()?.profile.id;
  const free = (characters.data ?? []).filter(
    (record) => record.ownerId === myId && record.campaignId === null,
  );
  const bring = useAction(
    (id: string) => updateCharacter(id, { campaignId: campaign.id }),
    [characterKeys.list, characterKeys.campaign(campaign.id)],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Trazer um agente seu">
      <div className={sheet.sheetDialogForm}>
        <p className={sheet.sheetMuted}>
          Só aparecem os agentes que ainda não estão em nenhuma campanha.
        </p>
        {characters.isPending && <p className={sheet.sheetMuted}>Buscando seus agentes…</p>}
        {characters.isSuccess && free.length === 0 && (
          <p className={sheet.sheetMuted}>Nenhum agente livre. Crie um novo para esta campanha.</p>
        )}
        <ul className={pages.campaignsPickList}>
          {free.map((record) => (
            <li key={record.id}>
              <Button
                tone="secondary"
                disabled={bring.isPending}
                onClick={() => bring.mutate(record.id, { onSuccess: () => onOpenChange(false) })}
              >
                {record.name}
              </Button>
            </li>
          ))}
        </ul>
        {bring.isError && (
          <p className={sheet.sheetError} role="alert">
            {describeError(bring.error)}
          </p>
        )}
      </div>
    </Dialog>
  );
}

export function CampaignAgentEmpty({ campaign }: { campaign: Campaign }) {
  const [bringing, setBringing] = useState(false);
  const [importing, setImporting] = useState(false);

  return (
    <>
      <EmptyState
        icon={IconUserPlus}
        title="Você ainda não tem agente nesta campanha"
        actions={
          <>
            <CreateAgentButton
              campaignId={campaign.id}
              label="Criar agente para a campanha"
              onImport={() => setImporting(true)}
            />
            <Button tone="secondary" onClick={() => setBringing(true)}>
              Trazer um agente meu
            </Button>
          </>
        }
      >
        O agente criado aqui já entra em {campaign.name}, e o mestre consegue ver a ficha.
      </EmptyState>
      <BringAgentDialog campaign={campaign} open={bringing} onOpenChange={setBringing} />
      <ImportCrisDialog open={importing} onOpenChange={setImporting} campaignId={campaign.id} />
    </>
  );
}
