import { IconBook } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { EntryLine } from "@/components/EntryLine";
import { SearchPick } from "@/components/SearchPick";
import type { CatalogEntry, HomebrewKind, OrdemCatalog } from "@/types/ordem";
import { withArticle } from "@/utils/campaigns/homebrew/homebrewDefaults";
import { homebrewSpec } from "@/utils/catalog/source";

const descriptionOf = (entry: CatalogEntry) => {
  const text = entry.data.description ?? entry.data.note;
  return typeof text === "string" ? text : "";
};

interface BookPickProps {
  kind: HomebrewKind;
  entries: readonly CatalogEntry[];
  catalog: OrdemCatalog;
  unit: string;
  onPick: (entry: CatalogEntry) => void;
}

export function BookPick({ kind, entries, catalog, unit, onPick }: BookPickProps) {
  const [choosing, setChoosing] = useState(false);
  const { line } = homebrewSpec(kind);
  if (entries.length === 0) return null;

  return (
    <>
      <Button className="justify-self-start" onClick={() => setChoosing(true)}>
        <IconBook aria-hidden="true" />
        Partir do livro
      </Button>
      <Dialog
        open={choosing}
        onOpenChange={setChoosing}
        title={`Partir de ${withArticle(kind)} do livro`}
      >
        <SearchPick
          label={`Escolher ${withArticle(kind)} do livro`}
          placeholder="Buscar no livro…"
          items={entries}
          keys={["name"]}
          idOf={(entry) => entry.slug}
          nameOf={(entry) => entry.name}
          detailOf={(entry) => (
            <EntryLine line={line?.(entry, catalog, unit) ?? { element: null, parts: [] }} />
          )}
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
      </Dialog>
    </>
  );
}
