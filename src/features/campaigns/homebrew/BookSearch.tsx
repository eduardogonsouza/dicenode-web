import { IconArrowRight } from "@tabler/icons-react";
import { useState } from "react";
import { SearchField } from "@/components/SearchField";
import { searchBy } from "@/lib/search";
import type { CatalogEntry } from "@/types/ordem";
import styles from "../../pages.module.scss";

interface BookSearchProps {
  label: string;
  entries: readonly CatalogEntry[];
  limit?: number;
  onPick: (entry: CatalogEntry) => void;
}

export function BookSearch({ label, entries, limit, onPick }: BookSearchProps) {
  const [query, setQuery] = useState("");
  const found = searchBy(entries, query, [(entry) => entry.name]).slice(0, limit);

  return (
    <div className={styles.homebrewBook}>
      <SearchField label={label} placeholder="Buscar no livro…" value={query} onChange={setQuery} />
      {found.length > 0 ? (
        <ul className={styles.homebrewBookList} aria-label="Resultados do livro">
          {found.map((entry) => (
            <li key={entry.slug}>
              <button
                type="button"
                className={styles.homebrewBookEntry}
                onClick={() => onPick(entry)}
              >
                <span>{entry.name}</span>
                <IconArrowRight aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.homebrewBookNone}>Nada com esse nome no livro.</p>
      )}
    </div>
  );
}
