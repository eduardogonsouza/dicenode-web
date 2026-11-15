import { IconBook } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import type { CreatedValues } from "@/features/characters/createdValues";
import { describeError } from "@/lib/api/describeError";
import { useDebouncedSave } from "@/lib/useDebouncedSave";
import type { HomebrewKind } from "@/types/homebrew";
import type { CatalogEntry } from "@/types/ordem";
import { BookSearch } from "./BookSearch";
import { homebrewData, homebrewValues } from "./homebrew";
import { startingValues } from "./homebrewDefaults";
import { HomebrewFormBody } from "./HomebrewForm";
import { firstValues, withArticle } from "./newEntry";
import { useHomebrewActions } from "./queries";
import sheet from "@/components/components.module.scss";
import styles from "../../pages.module.scss";

interface HomebrewSheetEditorProps {
  campaignId: string;
  kind: HomebrewKind;
  entry: CatalogEntry;
  fresh: boolean;
  bookEntries: readonly CatalogEntry[];
  onDone: () => void;
  onDiscarded: () => void;
}

const named = (values: CreatedValues) => Boolean(values.name?.trim());

export function HomebrewSheetEditor({
  campaignId,
  kind,
  entry,
  fresh,
  bookEntries,
  onDone,
  onDiscarded,
}: HomebrewSheetEditorProps) {
  const actions = useHomebrewActions(campaignId);
  const [values, setValues] = useState(() => startingValues(kind, homebrewValues(entry)));
  const [saved, setSaved] = useState(values);
  const [choosing, setChoosing] = useState(false);

  const write = (next: CreatedValues, after?: () => void) => {
    if (!named(next)) return;
    const draft = homebrewData(next);
    setSaved(next);
    actions.update.mutate(
      { id: entry.id, draft: { name: draft.name, data: draft.data } },
      { onSuccess: after },
    );
  };
  useDebouncedSave(values, saved, write);

  const finish = () => (values === saved ? onDone() : write(values, onDone));
  const discard = () => {
    setSaved(values);
    actions.remove.mutate(entry.id, { onSuccess: onDiscarded });
  };
  const status = !named(values)
    ? "Dê um nome para salvar"
    : actions.update.isPending
      ? "Salvando…"
      : values === saved
        ? "Salvo"
        : "Editando…";

  return (
    <section
      className={`${sheet.sheetPaper} ${styles.homebrewSheet}`}
      aria-label={`Editar ${entry.name}`}
    >
      <div className={styles.homebrewSheetBar}>
        {bookEntries.length > 0 && (
          <Button tone="outline" onClick={() => setChoosing(true)}>
            <IconBook aria-hidden="true" />
            Partir do livro
          </Button>
        )}
        <span className={styles.homebrewSheetStatus} aria-live="polite">
          {status}
        </span>
        {fresh && (
          <Button tone="outline" disabled={actions.remove.isPending} onClick={discard}>
            Excluir
          </Button>
        )}
        <Button tone="ink" disabled={!named(values)} onClick={finish}>
          Salvar
        </Button>
      </div>
      {(actions.update.isError || actions.remove.isError) && (
        <p className={sheet.sheetError} role="alert">
          {describeError(actions.update.error ?? actions.remove.error)}
        </p>
      )}
      <HomebrewFormBody campaignId={campaignId} kind={kind} values={values} onValues={setValues} />
      <Dialog
        open={choosing}
        onOpenChange={setChoosing}
        title={`Partir de ${withArticle(kind)} do livro`}
      >
        <BookSearch
          label={`Escolher ${withArticle(kind)} do livro`}
          entries={bookEntries}
          onPick={(book) => {
            setValues(firstValues(kind, book));
            setChoosing(false);
          }}
        />
      </Dialog>
    </section>
  );
}
