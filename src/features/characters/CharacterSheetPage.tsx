import { AssetScope } from "@/features/archive/assetScope";
import { IconArrowLeft, IconTrash } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { describeError } from "@/lib/api/describeError";
import type { CharacterRecord } from "@/types/characters";
import type { OrdemCatalog } from "@/types/ordem";
import { deleteCharacter } from "./api";
import { useCampaigns } from "@/features/campaigns/queries";
import { scopeCampaign } from "@/features/campaigns/scope";
import { CharacterSheet } from "./CharacterSheet";
import { HomebrewCreatorProvider } from "./homebrewCreator";
import { characterKeys } from "./queries";
import { useCharacterSheet, useSheetSource } from "./useCharacterSheet";
import styles from "./characters.module.scss";
import { textButtonClass } from "@/components/TextButton";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageTitle";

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

  return (
    <CharacterSheet sheet={sheet} onReload={onReload}>
      <PageTitle title={sheet.header.name} />
      <div className={styles.charactersSheetTools}>
        <Link to="/fichas" className={buttonClass("plain")}>
          <IconArrowLeft aria-hidden="true" />
          <span className={styles.charactersToolsLong}>Todas as </span>fichas
        </Link>
        {!sheet.locked && (
          <Button onClick={() => setDeleting(true)}>
            <IconTrash aria-hidden="true" />
            <span className={styles.charactersToolsLong}>Para a </span>lixeira
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Mandar ${sheet.header.name} para a lixeira?`}
        description="A ficha sai da lista e fica na lixeira, de onde dá para restaurar."
        confirmLabel="Mandar para a lixeira"
        onConfirm={() =>
          void deleteCharacter(record.id).then(() => {
            void client.invalidateQueries({ queryKey: characterKeys.list });
            void client.invalidateQueries({ queryKey: characterKeys.trash });
            void navigate("/fichas");
          })
        }
      />
    </CharacterSheet>
  );
}

export function CharacterSheetPage() {
  const { characterId = "" } = useParams();
  const { character, catalog, catalogPending, key, reload } = useSheetSource(characterId);
  const campaigns = useCampaigns();
  const campaign = scopeCampaign(character.data?.campaignId ?? null, campaigns.data);

  if (character.isPending || catalogPending) {
    return <Notice tone="status">Abrindo a ficha…</Notice>;
  }
  if (character.isError) {
    return (
      <Notice
        tone="alert"
        onRetry={() => void character.refetch()}
        actions={
          <Link to="/fichas" className={textButtonClass("manila")}>
            Voltar às fichas
          </Link>
        }
      >
        {describeError(character.error)}
      </Notice>
    );
  }
  return (
    <AssetScope campaignId={character.data.campaignId}>
      <HomebrewCreatorProvider campaign={campaign}>
        <SheetEditor key={key} record={character.data} catalog={catalog} onReload={reload} />
      </HomebrewCreatorProvider>
    </AssetScope>
  );
}
