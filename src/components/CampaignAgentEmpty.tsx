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
import { fitsCampaign, systemOf } from "@/utils/systems/systems";
import type { Campaign } from "@/types/campaigns";
import { updateCharacter } from "@/api/characters";
import { characterKeys, useCharacters } from "@/hooks/characters/queries";
import { PanelNote, PanelError } from "@/components/PanelText";

interface BringAgentDialogProps {
  campaign: Campaign;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function BringAgentDialog({ campaign, open, onOpenChange }: BringAgentDialogProps) {
  const characters = useCharacters(open);
  const myId = useSession()?.profile.id;
  const free = (characters.data ?? []).filter(
    (record) =>
      record.ownerId === myId &&
      record.campaignId === null &&
      fitsCampaign(record.system, campaign.system),
  );
  const bring = useAction(
    (id: string) => updateCharacter(id, { campaignId: campaign.id }),
    [characterKeys.list, characterKeys.campaign(campaign.id)],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Trazer um agente seu">
      <div className="grid gap-[13px]">
        <PanelNote>Só aparecem os agentes que ainda não estão em nenhuma campanha.</PanelNote>
        {characters.isPending && <PanelNote>Buscando seus agentes…</PanelNote>}
        {characters.isSuccess && free.length === 0 && (
          <PanelNote>Nenhum agente livre. Crie um novo para esta campanha.</PanelNote>
        )}
        <ul className="flex flex-wrap gap-2 m-0 p-0 list-none">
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
        {bring.isError && <PanelError role="alert">{describeError(bring.error)}</PanelError>}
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
        className="wrap-anywhere"
        actions={
          <>
            <CreateAgentButton
              campaignId={campaign.id}
              onImport={
                systemOf(campaign.system)?.importsCris ? () => setImporting(true) : undefined
              }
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
