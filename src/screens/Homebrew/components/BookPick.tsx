import { IconBook } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { EntryLine } from "@/components/EntryLine";
import { SearchPick } from "@/components/SearchPick";
import { useFantasyBook } from "@/hooks/catalog/useFantasyBook";
import { FantasyReading } from "@/screens/Catalog/components/FantasyReading";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import { withArticle, type Brew } from "@/utils/campaigns/homebrew/brews/brew";
import { originalName } from "@/utils/catalog/fantasyKinds";

const descriptionOf = (entry: CatalogEntry) => {
  const text = entry.data.description ?? entry.data.note;
  return typeof text === "string" ? text : "";
};

interface BookPickProps {
  brew: Brew;
  entries: readonly CatalogEntry[];
  catalog: OrdemCatalog;
  unit: string;
  onPick: (entry: CatalogEntry) => void;
}

export function BookPick({ brew, entries, catalog, unit, onPick }: BookPickProps) {
  const [choosing, setChoosing] = useState(false);
  const book = useFantasyBook(brew.book ?? "spell", brew.book !== undefined);
  const items = brew.book ? (book.data ?? []) : entries;
  if (items.length === 0) return null;

  return (
    <>
      <Button className="justify-self-start" onClick={() => setChoosing(true)}>
        <IconBook aria-hidden="true" />
        Partir do livro
      </Button>
      <Dialog
        open={choosing}
        onOpenChange={setChoosing}
        title={`Partir de ${withArticle(brew)} do livro`}
      >
        <SearchPick
          label={`Escolher ${withArticle(brew)} do livro`}
          placeholder="Buscar no livro…"
          items={items}
          keys={["name", originalName]}
          idOf={(entry) => entry.slug}
          nameOf={(entry) => entry.name}
          detailOf={(entry) => (
            <EntryLine line={brew.line?.(entry, catalog, unit) ?? { element: null, parts: [] }} />
          )}
          empty="Nada com esse nome no livro."
          reading={(entry) => (
            <>
              {brew.book ? (
                <FantasyReading entry={entry} />
              ) : (
                descriptionOf(entry) && <p>{descriptionOf(entry)}</p>
              )}
              <Button tone="primary" onClick={() => onPick(entry)}>
                Partir desta
              </Button>
            </>
          )}
        />
      </Dialog>
    </>
  );
}
