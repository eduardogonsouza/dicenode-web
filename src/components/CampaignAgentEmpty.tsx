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
import { PANEL_ERROR, PANEL_MUTED } from "@/components/panelClasses";
import { DIALOG_FORM } from "@/components/formClasses";

const PICK_LIST = "flex flex-wrap gap-2 m-0 p-0 list-none";

const EMPTY = "wrap-anywhere";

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
      <div className={DIALOG_FORM}>
        <p className={PANEL_MUTED}>
          Só aparecem os agentes que ainda não estão em nenhuma campanha.
        </p>
        {characters.isPending && <p className={PANEL_MUTED}>Buscando seus agentes…</p>}
        {characters.isSuccess && free.length === 0 && (
          <p className={PANEL_MUTED}>Nenhum agente livre. Crie um novo para esta campanha.</p>
        )}
        <ul className={PICK_LIST}>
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
          <p className={PANEL_ERROR} role="alert">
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
        className={EMPTY}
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
