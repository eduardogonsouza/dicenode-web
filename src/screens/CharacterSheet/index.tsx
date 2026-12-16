import { AssetScope } from "@/hooks/archive/assetScope";
import { IconArrowLeft, IconTrash } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { describeError } from "@/api/describeError";
import type { CharacterRecord } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { deleteCharacter } from "@/api/characters";
import { CharacterSheet } from "@/components/CharacterSheet";
import { refreshCharacters, restoreFromTrash } from "@/hooks/characters/queries";
import { toastUndo } from "@/components/Toaster";
import { useCharacterSheet, useSheetSource } from "@/hooks/characters/useCharacterSheet";
import { textButtonClass } from "@/components/TextButton";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageHeader";
import { useLeaveWarning } from "@/hooks/browser";
import { rememberPlace } from "@/utils/shell/recentPlaces";
import { withCampaign } from "@/utils/campaigns/scope";
import { useSession } from "@/utils/session/store";

const SHEET_TOOLS = [
  "flex justify-between gap-2 max-md:*:min-h-11 max-md:[&>[data-text-button]]:w-11",
  "max-md:[&>[data-text-button]]:p-0 max-md:[&>[data-text-button]]:justify-center",
].join(" ");

const TOOLS_LABEL = "max-md:sr-only";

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

  return (
    <CharacterSheet sheet={sheet} onReload={onReload}>
      <PageTitle title={sheet.header.name} />
      <div className={SHEET_TOOLS}>
        <Link to={agentsPath} className={buttonClass("secondary")}>
          <IconArrowLeft aria-hidden="true" />
          <span>Agentes</span>
        </Link>
        {!sheet.locked && (
          <Button onClick={() => setDeleting(true)}>
            <IconTrash aria-hidden="true" />
            <span className={TOOLS_LABEL}>Para a lixeira</span>
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Mandar ${sheet.header.name} para a lixeira?`}
        description="A ficha sai da lista e fica na lixeira, de onde dá para restaurar."
        confirmLabel="Mandar para a lixeira"
        tone="danger"
        onConfirm={() =>
          void deleteCharacter(record.id).then(() => {
            refreshCharacters(client);
            toastUndo(`${sheet.header.name} foi para a lixeira.`, () =>
              restoreFromTrash(client, record.id),
            );
            void navigate(agentsPath);
          })
        }
      />
    </CharacterSheet>
  );
}

export function CharacterSheetPage() {
  const { characterId = "" } = useParams();
  const { character, catalog, catalogPending, key, reload } = useSheetSource(characterId);

  if (character.isPending || catalogPending) {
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
