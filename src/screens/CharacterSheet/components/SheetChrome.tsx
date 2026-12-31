import { IconArrowLeft, IconDots } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { deleteCharacter } from "@/api/characters";
import { describeError } from "@/api/describeError";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { PageTitle } from "@/components/PageHeader";
import { toastUndo } from "@/components/Toaster";
import { useLeaveWarning } from "@/hooks/browser";
import {
  refreshCharacters,
  restoreFromTrash,
  useDuplicateCharacter,
} from "@/hooks/characters/queries";
import type { CharacterSheetSession } from "@/hooks/characters/useCharacterSheet";
import { useJsonDownload } from "@/hooks/transfer/useJsonDownload";
import type { CharacterRecord } from "@/types/character";
import { withCampaign } from "@/utils/campaigns/scope";
import { useSession } from "@/utils/session/store";
import { rememberPlace } from "@/utils/shell/recentPlaces";
import { writeAgent } from "@/utils/transfer/agents";

interface SheetChromeProps {
  record: CharacterRecord;
  sheet: Pick<CharacterSheetSession, "header" | "locked" | "unsaved"> & { stored: object };
  newer: boolean;
  extra?: readonly MenuOption[];
  children: (slots: { back: ReactNode; actions: ReactNode }) => ReactNode;
}

export function SheetChrome({ record, sheet, newer, extra = [], children }: SheetChromeProps) {
  const client = useQueryClient();
  const navigate = useNavigate();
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
    ...extra,
    { label: "Imprimir", onSelect: () => window.print() },
    ...(newer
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
      {children({
        back: (
          <Link
            to={agentsPath}
            className={buttonClass(
              "secondary",
              "max-md:min-h-11 max-xs:px-2 max-md:[&_svg]:size-[1.3em]",
            )}
          >
            <IconArrowLeft aria-hidden="true" />
            <span>Agentes</span>
          </Link>
        ),
        actions: (
          <OptionsMenu
            label="Mais ações"
            options={options}
            trigger={<Button className="max-md:min-h-11 max-xs:px-2 max-md:[&_svg]:size-[1.3em]" />}
          >
            <IconDots aria-hidden="true" />
            <span className="max-md:sr-only">Mais ações</span>
          </OptionsMenu>
        ),
      })}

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
