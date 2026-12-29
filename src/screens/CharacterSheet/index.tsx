import { AssetScope } from "@/hooks/archive/assetScope";
import { IconArrowLeft, IconDots } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { ConfirmDialog } from "@/components/Dialog";
import { describeError } from "@/api/describeError";
import type { CharacterRecord } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { deleteCharacter } from "@/api/characters";
import { CharacterSheet } from "@/components/CharacterSheet";
import {
  refreshCharacters,
  restoreFromTrash,
  useDuplicateCharacter,
} from "@/hooks/characters/queries";
import { toastUndo } from "@/components/Toaster";
import { useCharacterSheet, useSheetSource } from "@/hooks/characters/useCharacterSheet";
import { useJsonDownload } from "@/hooks/transfer/useJsonDownload";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { writeAgent } from "@/utils/transfer/agents";
import { textButtonClass } from "@/components/TextButton";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageHeader";
import { useLeaveWarning } from "@/hooks/browser";
import { rememberPlace } from "@/utils/shell/recentPlaces";
import { withCampaign } from "@/utils/campaigns/scope";
import { useSession } from "@/utils/session/store";

interface SheetEditorProps {
  record: CharacterRecord;
  catalog: OrdemCatalog;
  onReload: () => void;
}

function SheetEditor({ record, catalog, onReload }: SheetEditorProps) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const sheet = useCharacterSheet(record, catalog);
  const [deleting, setDeleting] = useState(false);
  useLeaveWarning(sheet.unsaved);
  const userId = useSession()?.profile.id;
  const name = sheet.header.name;
  const agentsPath = withCampaign("/fichas", record.campaignId);
  useEffect(() => {
    if (userId) rememberPlace("ficha", { userId, to: `/fichas/${record.id}`, name });
  }, [userId, record.id, name]);
  const duplicate = useDuplicateCharacter();
  const download = useJsonDownload("agentes", [record.campaignId, null]);
  const archive = useMutation({
    mutationFn: () => deleteCharacter(record.id),
    onSuccess: () => {
      refreshCharacters(client);
      toastUndo(`${name} foi para a lixeira.`, () => restoreFromTrash(client, record.id));
      void navigate(agentsPath);
    },
  });
  const askToArchive = () => {
    archive.reset();
    setDeleting(true);
  };
  const options: MenuOption[] = [
    { label: "Imprimir", onSelect: () => window.print() },
    ...(normalizeCharacter(record.data).readOnly
      ? []
      : [
          download(
            "Baixar JSON",
            () => [
              writeAgent({ ...record, name, playerName: sheet.header.player, data: sheet.stored }),
            ],
            name,
          ),
        ]),
    ...(sheet.locked
      ? []
      : [
          {
            label: duplicate.isPending ? "Duplicando…" : "Duplicar ficha",
            onSelect: () => {
              if (!duplicate.isPending)
                duplicate.mutate({
                  name,
                  campaignId: record.campaignId,
                  playerName: sheet.header.player,
                  system: record.system,
                  imageAssetId: record.imageAssetId,
                  data: sheet.stored,
                });
            },
          },
          { label: "Mandar para a lixeira", danger: true, onSelect: askToArchive },
        ]),
  ];

  return (
    <>
      <PageTitle title={sheet.header.name} />
      <CharacterSheet
        sheet={sheet}
        onReload={onReload}
        back={
          <Link
            to={agentsPath}
            className={buttonClass(
              "secondary",
              "max-md:min-h-11 max-[361px]:px-2.5 max-md:[&_svg]:size-[1.3em]",
            )}
          >
            <IconArrowLeft aria-hidden="true" />
            <span>Agentes</span>
          </Link>
        }
        actions={
          <OptionsMenu
            label="Mais ações"
            options={options}
            trigger={
              <Button className="max-md:min-h-11 max-[361px]:px-2.5 max-md:[&_svg]:size-[1.3em]" />
            }
          >
            <IconDots aria-hidden="true" />
            <span className="max-md:sr-only">Mais ações</span>
          </OptionsMenu>
        }
      />

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Mandar ${sheet.header.name} para a lixeira?`}
        description="A ficha sai da lista e fica na lixeira, de onde dá para restaurar."
        confirmLabel="Mandar para a lixeira"
        tone="danger"
        pending={archive.isPending}
        error={archive.isError ? describeError(archive.error) : null}
        onConfirm={() => archive.mutate()}
      />
    </>
  );
}

export function CharacterSheetPage() {
  const { characterId = "" } = useParams();
  const { character, catalog, rulesPending, key, reload } = useSheetSource(characterId);

  if (character.isPending || rulesPending) {
    return <Notice tone="status">Abrindo a ficha…</Notice>;
  }
  if (character.isError) {
    return (
      <Notice
        tone="alert"
        onRetry={() => void character.refetch()}
        actions={
          <Link to="/fichas" className={textButtonClass()}>
            Voltar aos agentes
          </Link>
        }
      >
        {describeError(character.error)}
      </Notice>
    );
  }
  return (
    <AssetScope campaignId={character.data.campaignId}>
      <SheetEditor key={key} record={character.data} catalog={catalog} onReload={reload} />
    </AssetScope>
  );
}
