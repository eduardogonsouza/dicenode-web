import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { createCharacter, deleteCharacter, deliverCharacter } from "@/api/characters";
import { describeError } from "@/api/describeError";
import { ConfirmDialog } from "@/components/Dialog";
import { Select } from "@/components/FormControls";
import { buttonClass } from "@/components/Button";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { useMembers } from "@/hooks/campaigns/queries";
import { characterKeys, refreshCharacters, restoreFromTrash } from "@/hooks/characters/queries";
import { toastUndo } from "@/components/Toaster";
import { normalizeCharacter } from "@/utils/characters/normalize";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import type { BrowseView } from "@/types/browse";
import styles from "@/styles/characters.module.scss";
import browse from "@/styles/browse.module.scss";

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
      toast.success(`Ficha passada para ${player?.displayName ?? "o jogador da campanha"}.`);
      onClose();
    },
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open && !delivery.isPending) onClose();
      }}
      title={`Passar ${record.name} para um jogador`}
      description="O jogador passa a ser dono da ficha. Os mestres da campanha continuam podendo editá-la."
      confirmLabel="Passar a ficha"
      confirmDisabled={!player}
      pending={delivery.isPending}
      error={delivery.isError ? describeError(delivery.error) : null}
      onConfirm={() => delivery.mutate()}
    >
      <div className={styles.agentDeliveryFields}>
        {!record.campaignId && (
          <label>
            Campanha
            <Select
              value={campaignId}
              disabled={delivery.isPending}
              options={[
                { value: "", label: "Escolha uma campanha" },
                ...campaigns.map(({ id, name }) => ({ value: id, label: name })),
              ]}
              onChange={(event) => {
                setCampaignId(event.currentTarget.value);
                setPlayerId("");
              }}
            />
          </label>
        )}
        <label>
          Jogador da campanha
          <Select
            value={playerId}
            disabled={!players.length || delivery.isPending}
            options={[
              { value: "", label: "Escolha um jogador" },
              ...players.map(({ userId, displayName }) => ({
                value: userId,
                label: displayName ?? "Jogador sem nome",
              })),
            ]}
            onChange={(event) => setPlayerId(event.currentTarget.value)}
          />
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
      refreshCharacters(client);
      toastUndo(`${record.name} foi para a lixeira.`, () => restoreFromTrash(client, record.id));
      setAction(null);
    },
  });
  const duplicate = useMutation({
    mutationFn: () =>
      createCharacter({
        name: `${record.name} (cópia)`,
        campaignId: record.campaignId,
        playerName: record.playerName,
        system: record.system,
        imageAssetId: record.imageAssetId,
        data: normalizeCharacter(record.data).data,
      }),
    onSuccess: (copy) => {
      void client.invalidateQueries({ queryKey: characterKeys.list });
      toast.success(`Cópia criada: ${copy.name}.`);
    },
    onError: (error) => toast.error(describeError(error)),
  });
  const menuOptions: MenuOption[] = [
    ...(campaigns.length > 0
      ? [{ label: "Passar para o jogador…", onSelect: () => setAction("deliver") }]
      : []),
    ...(canArchive && !normalizeCharacter(record.data).readOnly
      ? [
          {
            label: duplicate.isPending ? "Duplicando…" : "Duplicar ficha",
            onSelect: () => {
              if (!duplicate.isPending) duplicate.mutate();
            },
          },
        ]
      : []),
    ...(canArchive
      ? [
          {
            label: "Mandar para a lixeira",
            danger: true,
            onSelect: () => {
              archive.reset();
              setAction("archive");
            },
          },
        ]
      : []),
  ];

  return (
    <>
      <Link
        to={`/fichas/${record.id}`}
        className={browse.browseSurface}
        tabIndex={-1}
        aria-hidden="true"
      />
      <span
        className={browse.browseActions}
        data-view={view}
        role="group"
        aria-label={`Ações de ${record.name}`}
      >
        <Link to={`/fichas/${record.id}`} className={buttonClass("secondary")}>
          Abrir ficha
        </Link>
        <OptionsMenu label="Mais" options={menuOptions} />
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
          tone="danger"
          pending={archive.isPending}
          error={archive.isError ? describeError(archive.error) : null}
          onConfirm={() => archive.mutate()}
        />
      )}
    </>
  );
}
