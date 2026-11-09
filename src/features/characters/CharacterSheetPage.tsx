import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ConfirmDialog } from "@/components/Dialog";
import { describeError } from "@/lib/api/describeError";
import type { CharacterRecord } from "@/types/characters";
import type { OrdemCatalog } from "@/types/ordem";
import { deleteCharacter } from "./api";
import { CharacterSheet } from "./CharacterSheet";
import { characterKeys } from "./queries";
import { useCharacterSheet, useSheetSource } from "./useCharacterSheet";
import styles from "./Characters.module.css";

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
      <div className={styles.sheetFoot}>
        <Link to="/fichas" className={styles.textButton}>
          ← Todas as fichas
        </Link>
        {!sheet.locked && (
          <button type="button" className={styles.textButton} onClick={() => setDeleting(true)}>
            Mandar para a lixeira
          </button>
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

  if (character.isPending || catalogPending) {
    return <p className={styles.notice}>Abrindo a ficha…</p>;
  }
  if (character.isError) {
    return (
      <p className={styles.notice} role="alert">
        {describeError(character.error)} <Link to="/fichas">Voltar às fichas</Link>
      </p>
    );
  }
  return <SheetEditor key={key} record={character.data} catalog={catalog} onReload={reload} />;
}
