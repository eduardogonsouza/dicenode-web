import { IconBook } from "@tabler/icons-react";
import { useState, type ComponentType } from "react";
import { BrewBody } from "@/components/BrewReading";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { EntryLine } from "@/components/EntryLine";
import { SearchPick } from "@/components/SearchPick";
import { useSystemBook } from "@/hooks/catalog/useCatalogBook";
import { FantasyReading } from "@/screens/Catalog/components/FantasyReading";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import { withArticle, type Brew } from "@/utils/campaigns/homebrew/brews/brew";
import { shortLine } from "@/utils/campaigns/homebrew/brews/fields";
import { originalName } from "@/utils/catalog/fantasyKinds";
import type { SystemSlug } from "@/utils/systems/systems";

const OWN_READINGS: Partial<Record<SystemSlug, ComponentType<{ entry: CatalogEntry }>>> = {
  "fantasia-5e": FantasyReading,
};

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
  const book = useSystemBook(brew.book ?? "", brew.kind, brew.book !== undefined);
  const OwnReading = brew.book && OWN_READINGS[brew.book];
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
            <EntryLine line={brew.line?.(entry, catalog, unit) ?? shortLine(brew, entry)} />
          )}
          empty="Nada com esse nome no livro."
          reading={(entry) => (
            <>
              {OwnReading ? (
                <OwnReading entry={entry} />
              ) : brew.book ? (
                <BrewBody brew={brew} entry={entry} />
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
