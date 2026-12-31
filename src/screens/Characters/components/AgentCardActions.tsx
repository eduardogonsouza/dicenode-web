import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { deleteCharacter, deliverCharacter } from "@/api/characters";
import { describeError } from "@/api/describeError";
import { ConfirmDialog } from "@/components/Dialog";
import { Select } from "@/components/FormControls";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { useMembers } from "@/hooks/campaigns/queries";
import {
  characterKeys,
  refreshCharacters,
  restoreFromTrash,
  useDuplicateCharacter,
} from "@/hooks/characters/queries";
import { useJsonDownload } from "@/hooks/transfer/useJsonDownload";
import { toastUndo } from "@/components/Toaster";
import { readSystemSheet } from "@/utils/systems/sheets";
import { isOrdem } from "@/utils/systems/systems";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { writeAgent } from "@/utils/transfer/agents";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import type { BrowseView } from "@/types/browse";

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
      <div className="grid grid-cols-1 gap-3 my-3.5 [&_label]:grid [&_label]:grid-cols-1 [&_label]:gap-1 [&_p]:m-0">
        {!record.campaignId && (
          <label>
            Campanha
            <Select
              className="[--field-height:auto] min-h-10 py-1 wrap-anywhere"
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
            className="[--field-height:auto] min-h-10 py-1 wrap-anywhere"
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
  const duplicate = useDuplicateCharacter();
  const download = useJsonDownload("agentes", [record.campaignId, null]);
  const { data, readOnly } = isOrdem(record.system)
    ? normalizeCharacter(record.data)
    : readSystemSheet(record.system, record.data);
  const menuOptions: MenuOption[] = [
    ...(campaigns.length > 0
      ? [{ label: "Passar para o jogador…", onSelect: () => setAction("deliver") }]
      : []),
    ...(readOnly ? [] : [download("Baixar JSON", () => [writeAgent(record)], record.name)]),
    ...(canArchive && !readOnly
      ? [
          {
            label: duplicate.isPending ? "Duplicando…" : "Duplicar ficha",
            onSelect: () => {
              if (!duplicate.isPending)
                duplicate.mutate({
                  name: record.name,
                  campaignId: record.campaignId,
                  playerName: record.playerName,
                  system: record.system,
                  imageAssetId: record.imageAssetId,
                  data,
                });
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
        className="absolute inset-0"
        data-browse-surface=""
        tabIndex={-1}
        aria-hidden="true"
      />
      {menuOptions.length > 0 && (
        <span
          className={view === "grid" ? "absolute z-1 top-1.5 right-1.5" : "relative z-1 ml-auto"}
        >
          <OptionsMenu
            label={`Opções de ${record.name}`}
            triggerClassName="grid place-items-center size-9 pointer-coarse:size-11 p-0 text-text bg-bg/70 border-0 rounded-sm cursor-pointer hover:bg-bg focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-1 [&_svg]:size-[18px]"
            options={menuOptions}
          />
        </span>
      )}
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
