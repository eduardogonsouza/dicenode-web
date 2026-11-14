import { IconUserPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { AgentCards } from "@/features/characters/AgentCard";
import { updateCharacter } from "@/features/characters/api";
import { characterKeys, useCampaignCharacters, useCharacters } from "@/features/characters/queries";
import { describeError } from "@/lib/api/describeError";
import { useSession } from "@/lib/session/store";
import type { Campaign } from "@/types/campaigns";
import { useAction } from "../queries";
import sheet from "@/components/components.module.scss";
import styles from "../../pages.module.scss";

function BringAgentDialog({
  campaign,
  open,
  onOpenChange,
}: {
  campaign: Campaign;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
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
        <ul className={styles.campaignsPickList}>
          {free.map((record) => (
            <li key={record.id}>
              <Button
                tone="outline"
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

export function MyAgentPart({ campaign }: { campaign: Campaign }) {
  const characters = useCampaignCharacters(campaign.id);
  const myId = useSession()?.profile.id;
  const mine = (characters.data ?? []).filter((record) => record.ownerId === myId);
  const [bringing, setBringing] = useState(false);

  return (
    <section className={styles.campaignsPartBody} aria-label="Meu agente">
      {characters.isPending && <p className={sheet.sheetMuted}>Buscando seu agente…</p>}
      {characters.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(characters.error)}
        </p>
      )}
      {mine.length > 0 && <AgentCards records={mine} />}
      {characters.isSuccess && mine.length === 0 && (
        <EmptyState
          title="Você ainda não tem agente nesta campanha"
          actions={
            <div className={sheet.sheetInlineActions}>
              <Link to={`/fichas/nova?campanha=${campaign.id}`} className={buttonClass("ink")}>
                <IconUserPlus aria-hidden="true" />
                Criar agente
              </Link>
              <Button tone="outline" onClick={() => setBringing(true)}>
                Trazer um agente meu
              </Button>
            </div>
          }
        >
          O agente criado aqui já entra em {campaign.name}, e o mestre consegue ver a ficha.
        </EmptyState>
      )}
      <BringAgentDialog campaign={campaign} open={bringing} onOpenChange={setBringing} />
    </section>
  );
}
