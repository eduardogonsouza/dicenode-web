import { IconBook } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { SearchPick } from "@/components/SearchPick";
import type { CreatedValues } from "@/types/character";
import { describeError } from "@/api/describeError";
import { useDebouncedSave } from "@/hooks/useDebouncedSave";
import type { CatalogEntry, HomebrewKind } from "@/types/ordem";
import { homebrewData, homebrewValues } from "@/utils/campaigns/homebrew/homebrew";
import { startingValues } from "@/utils/campaigns/homebrew/homebrewDefaults";
import { HomebrewFormBody } from "./HomebrewForm";
import { firstValues, withArticle } from "@/utils/campaigns/homebrew/newEntry";
import { useHomebrewActions } from "@/hooks/campaigns/homebrew/queries";
import { PANEL_ERROR } from "@/components/panelClasses";
import { EDITING, SAVED_ON_ACCOUNT, SAVING } from "@/utils/saveLabels";

const HOMEBREW_SHEET = `rounded-lg bg-surface max-md:p-5 grid content-start gap-4.5 p-[18px_22px_26px] text-text`;

const HOMEBREW_SHEET_BAR =
  "flex flex-wrap items-center gap-2 pb-3 [border-bottom:1px_solid_var(--line)]";

const HOMEBREW_SHEET_STATUS = "ml-auto [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";

interface BookPickProps {
  label: string;
  entries: readonly CatalogEntry[];
  lineOf: (entry: CatalogEntry) => ReactNode;
  limit?: number;
  onPick: (entry: CatalogEntry) => void;
  columns?: boolean;
}

const descriptionOf = (entry: CatalogEntry) => {
  const text = entry.data.description ?? entry.data.note;
  return typeof text === "string" ? text : "";
};

export function BookPick({ label, entries, lineOf, limit, onPick, columns }: BookPickProps) {
  return (
    <SearchPick
      columns={columns}
      label={label}
      placeholder="Buscar no livro…"
      items={entries}
      keys={["name"]}
      idOf={(entry) => entry.slug}
      nameOf={(entry) => entry.name}
      detailOf={lineOf}
      limit={limit}
      empty="Nada com esse nome no livro."
      reading={(entry) => (
        <>
          {descriptionOf(entry) && <p>{descriptionOf(entry)}</p>}
          <Button tone="primary" onClick={() => onPick(entry)}>
            Partir desta
          </Button>
        </>
      )}
    />
  );
}

interface HomebrewSheetEditorProps {
  campaignId: string;
  kind: HomebrewKind;
  entry: CatalogEntry;
  fresh: boolean;
  bookEntries: readonly CatalogEntry[];
  bookLine: (entry: CatalogEntry) => ReactNode;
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
  bookLine,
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
      ? SAVING
      : values === saved
        ? SAVED_ON_ACCOUNT
        : EDITING;

  return (
    <section className={HOMEBREW_SHEET} aria-label={`Editar ${entry.name}`}>
      <div className={HOMEBREW_SHEET_BAR}>
        {bookEntries.length > 0 && (
          <Button tone="secondary" onClick={() => setChoosing(true)}>
            <IconBook aria-hidden="true" />
            Partir do livro
          </Button>
        )}
        <span className={HOMEBREW_SHEET_STATUS} aria-live="polite">
          {status}
        </span>
        {fresh && (
          <Button tone="secondary" disabled={actions.remove.isPending} onClick={discard}>
            Excluir
          </Button>
        )}
        <Button tone="primary" disabled={!named(values)} onClick={finish}>
          Salvar
        </Button>
      </div>
      {(actions.update.isError || actions.remove.isError) && (
        <p className={PANEL_ERROR} role="alert">
          {describeError(actions.update.error ?? actions.remove.error)}
        </p>
      )}
      <HomebrewFormBody campaignId={campaignId} kind={kind} values={values} onValues={setValues} />
      <Dialog
        open={choosing}
        onOpenChange={setChoosing}
        title={`Partir de ${withArticle(kind)} do livro`}
      >
        <BookPick
          label={`Escolher ${withArticle(kind)} do livro`}
          entries={bookEntries}
          lineOf={bookLine}
          onPick={(book) => {
            setValues(firstValues(kind, book));
            setChoosing(false);
          }}
        />
      </Dialog>
    </section>
  );
}
