import { IconBook2 } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { EntryLine } from "@/components/EntryLine";
import type { FantasyChange } from "@/components/FantasyPieces";
import { FantasyReading } from "@/screens/Catalog/components/FantasyReading";
import { Notice } from "@/components/Notice";
import { CatalogFold } from "@/components/ReadingParts";
import { SearchPick } from "@/components/SearchPick";
import { SmallButton } from "@/components/SmallButton";
import { toastUndo } from "@/components/Toaster";
import { useFantasyBook } from "@/hooks/catalog/useFantasyBook";
import type { FantasySheet } from "@/types/fantasy";
import type { CatalogEntry } from "@/types/ordem";
import { EMPTY_CATALOG } from "@/utils/ordem/catalog";
import {
  FANTASY_KINDS,
  originalName,
  type FantasyKind as BookKind,
} from "@/utils/catalog/fantasyKinds";
import { SYSTEM_PARAM } from "@/utils/catalog/source";
import {
  bookBackgroundSchema,
  bookChanges,
  bookClassSchema,
  bookFeatSchema,
  bookSpeciesSchema,
  fitsSheet,
  pickBackground,
  pickClass,
  pickFeat,
  pickSpecies,
  readBook,
  withoutPick,
} from "@/utils/systems/fantasy/book";
import { MAX_FEATURES } from "@/utils/systems/fantasy/schema";
import { FANTASY_SYSTEM } from "@/utils/systems/systems";

type FantasyKind = Extract<BookKind, "class" | "species" | "background" | "feat">;

interface BookPickProps {
  kind: FantasyKind;
  data: FantasySheet;
  onChange: FantasyChange;
}

const TITLES: Record<FantasyKind, string> = {
  class: "Escolher a classe",
  species: "Escolher a espécie",
  background: "Escolher o antecedente",
  feat: "Escolher um talento",
};

const NOUNS: Record<FantasyKind, string> = {
  class: "classe",
  species: "espécie",
  background: "antecedente",
  feat: "talento",
};

function picked(sheet: FantasySheet, entry: CatalogEntry): FantasySheet | null {
  const pick = <T,>(
    [found]: readonly T[],
    apply: (current: FantasySheet, item: T) => FantasySheet,
  ) => (found ? apply(sheet, found) : null);
  switch (entry.kind) {
    case "class":
      return pick(readBook([entry], bookClassSchema), pickClass);
    case "species":
      return pick(readBook([entry], bookSpeciesSchema), pickSpecies);
    case "background":
      return pick(readBook([entry], bookBackgroundSchema), pickBackground);
    default:
      return pick(readBook([entry], bookFeatSchema), pickFeat);
  }
}

interface PickedReadingProps extends Omit<BookPickProps, "kind"> {
  entry: CatalogEntry;
  onDone: () => void;
}

function PickedReading({ entry, data, onChange, onDone }: PickedReadingProps) {
  const after = picked(data, entry);
  if (!after) return <p>Não deu para ler este item.</p>;
  const changes = bookChanges(data, after);
  const fits = fitsSheet(after);
  return (
    <>
      {changes.length > 0 ? (
        <dl
          className="grid w-full m-0 [&>div]:grid [&>div]:gap-0.5 [&>div]:py-1.5 [&>div]:border-b [&>div]:border-line [&_dt]:[font:600_var(--text-xs)/1.3_var(--font-sans)] [&_dt]:text-muted [&_dd]:m-0 [&_dd]:[font:500_var(--text-md)/1.4_var(--font-sans)] [&_dd]:wrap-anywhere"
          aria-label="O que muda na ficha"
        >
          {changes.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>A ficha já tem tudo isto.</p>
      )}
      {!fits && (
        <Notice tone="alert">
          A ficha guarda até {MAX_FEATURES} características. Remova algumas antes.
        </Notice>
      )}
      <Button
        tone="primary"
        disabled={!fits || changes.length === 0}
        onClick={() => {
          onChange(() => after);
          toastUndo(`${entry.name} na ficha.`, () =>
            onChange((current) => withoutPick(current, data, after)),
          );
          onDone();
        }}
      >
        Usar {entry.name}
      </Button>
      <CatalogFold>
        <summary>Ler tudo</summary>
        <div className="grid gap-4">
          <FantasyReading entry={entry} />
        </div>
      </CatalogFold>
    </>
  );
}

export function BookPick({ kind, data, onChange }: BookPickProps) {
  const [open, setOpen] = useState(false);
  const book = useFantasyBook(kind, open);
  const spec = FANTASY_KINDS.find((item) => item.kind === kind);
  return (
    <>
      <SmallButton aria-label={`Escolher ${NOUNS[kind]} do livro`} onClick={() => setOpen(true)}>
        <IconBook2 aria-hidden="true" />
        Escolher do livro
      </SmallButton>
      <Dialog open={open} onOpenChange={setOpen} title={TITLES[kind]}>
        {book.isPending && <Notice tone="status">Abrindo o livro…</Notice>}
        {book.isError && (
          <Notice tone="alert" onRetry={() => void book.refetch()}>
            {describeError(book.error)}
          </Notice>
        )}
        {book.data && (
          <SearchPick
            label={`Buscar ${NOUNS[kind]}`}
            items={book.data}
            keys={[(entry) => entry.name, originalName]}
            idOf={(entry) => entry.id}
            nameOf={(entry) => entry.name}
            detailOf={(entry) => spec?.line && <EntryLine line={spec.line(entry, EMPTY_CATALOG)} />}
            reading={(entry) => (
              <PickedReading
                entry={entry}
                data={data}
                onChange={onChange}
                onDone={() => setOpen(false)}
              />
            )}
            footer={() => (
              <Link
                className="justify-self-start text-text [text-underline-offset:3px] [font:600_var(--text-md)/1.4_var(--font-sans)]"
                to={`/catalogo/${spec?.path}?${SYSTEM_PARAM}=${FANTASY_SYSTEM}`}
              >
                Abrir no Catálogo
              </Link>
            )}
          />
        )}
      </Dialog>
    </>
  );
}
