import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { deleteCharacter, deliverCharacter } from "@/api/characters";
import { describeError } from "@/api/describeError";
import { ConfirmDialog } from "@/components/Dialog";
import { inputClass } from "@/components/PaperControls";
import { Button, buttonClass } from "@/components/Button";
import { useMembers } from "@/hooks/campaigns/queries";
import { characterKeys } from "@/hooks/characters/queries";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import type { BrowseView } from "@/types/browse";
import styles from "@/styles/characters.module.scss";

function DeliveryDialog({
  record,
  campaigns,
  onClose,
}: {
  record: CharacterRecord;
  campaigns: Campaign[];
  onClose: () => void;
}) {
  const [campaignId, setCampaignId] = useState(
    record.campaignId ?? (campaigns.length === 1 ? (campaigns[0]?.id ?? "") : ""),
  );
  const [playerId, setPlayerId] = useState("");
  const members = useMembers(campaignId);
  const players = (members.data ?? []).filter(({ role }) => role === "player");
  const player = players.find(({ userId }) => userId === playerId);
  const client = useQueryClient();
  const delivery = useMutation({
    mutationFn: () => deliverCharacter(record.id, campaignId, playerId),
    onSuccess: (next) => {
      client.setQueryData(characterKeys.one(record.id), next);
      void client.invalidateQueries({ queryKey: characterKeys.list });
      toast.success(`Ficha entregue a ${player?.displayName ?? "jogador da campanha"}.`);
      onClose();
    },
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open && !delivery.isPending) onClose();
      }}
      title={`Entregar ${record.name}`}
      description="O jogador passa a ser dono da ficha. Os mestres da campanha continuam podendo editá-la."
      confirmLabel="Entregar ficha"
      confirmDisabled={!player}
      pending={delivery.isPending}
      error={delivery.isError ? describeError(delivery.error) : null}
      onConfirm={() => delivery.mutate()}
    >
      <div className={styles.agentDeliveryFields}>
        {!record.campaignId && (
          <label>
            Campanha
            <select
              className={inputClass}
              value={campaignId}
              disabled={delivery.isPending}
              onChange={(event) => {
                setCampaignId(event.currentTarget.value);
                setPlayerId("");
              }}
            >
              <option value="">Escolha uma campanha</option>
              {campaigns.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Jogador da campanha
          <select
            className={inputClass}
            value={playerId}
            disabled={!players.length || delivery.isPending}
            onChange={(event) => setPlayerId(event.currentTarget.value)}
          >
            <option value="">Escolha um jogador</option>
            {players.map(({ userId, displayName }) => (
              <option key={userId} value={userId}>
                {displayName ?? "Jogador sem nome"}
              </option>
            ))}
          </select>
        </label>
        {campaignId &&
          (members.isPending ? (
            <p role="status">Carregando jogadores…</p>
          ) : members.isError ? (
            <p role="alert">{describeError(members.error)}</p>
          ) : !players.length ? (
            <p>Esta campanha ainda não tem jogadores.</p>
          ) : null)}
      </div>
    </ConfirmDialog>
  );
}

export function AgentCardActions({
  record,
  campaigns,
  canArchive,
  view,
}: {
  record: CharacterRecord;
  campaigns: Campaign[];
  canArchive: boolean;
  view: BrowseView;
}) {
  const [action, setAction] = useState<"deliver" | "archive" | null>(null);
  const client = useQueryClient();
  const archive = useMutation({
    mutationFn: () => deleteCharacter(record.id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: characterKeys.list });
      void client.invalidateQueries({ queryKey: characterKeys.trash });
      toast.success("Ficha mandada para a lixeira.");
      setAction(null);
    },
  });
  return (
    <>
      <Link
        to={`/fichas/${record.id}`}
        className={styles.agentCardSurface}
        tabIndex={-1}
        aria-hidden="true"
      />
      <span
        className={styles.agentCardActions}
        data-view={view}
        role="group"
        aria-label={`Ações de ${record.name}`}
      >
        <Link to={`/fichas/${record.id}`} className={buttonClass("ink")}>
          Abrir ficha
        </Link>
        {campaigns.length > 0 && (
          <Button tone="ink" onClick={() => setAction("deliver")}>
            Entregar ficha
          </Button>
        )}
        {canArchive && (
          <Button
            tone="ink"
            onClick={() => {
              archive.reset();
              setAction("archive");
            }}
          >
            Mandar para a lixeira
          </Button>
        )}
      </span>
      {action === "deliver" && (
        <DeliveryDialog record={record} campaigns={campaigns} onClose={() => setAction(null)} />
      )}
      {action === "archive" && (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open && !archive.isPending) setAction(null);
          }}
          title={`Mandar ${record.name} para a lixeira?`}
          description="A ficha pode ser restaurada na lixeira."
          confirmLabel="Mandar para a lixeira"
          pending={archive.isPending}
          error={archive.isError ? describeError(archive.error) : null}
          onConfirm={() => archive.mutate()}
        />
      )}
    </>
  );
}
