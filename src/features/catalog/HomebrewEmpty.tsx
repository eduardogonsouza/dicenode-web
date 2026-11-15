import { IconPlus } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import type { ReactNode } from "react";
import { BookPick } from "@/features/campaigns/homebrew/HomebrewSheetEditor";
import { emptyTitle, KIND_NAME, withArticle } from "@/features/campaigns/homebrew/newEntry";
import type { CatalogEntry, HomebrewKind } from "@/types/ordem";
import sheet from "@/components/components.module.scss";
import styles from "./catalog.module.scss";

const BOOK_RESULTS = 6;

interface HomebrewEmptyProps {
  kind: HomebrewKind;
  master: boolean;
  bookEntries: readonly CatalogEntry[];
  bookLine: (entry: CatalogEntry) => ReactNode;
  creating: boolean;
  onCreate: () => void;
  onPick: (entry: CatalogEntry) => void;
}

export function HomebrewEmpty({
  kind,
  master,
  bookEntries,
  bookLine,
  creating,
  onCreate,
  onPick,
}: HomebrewEmptyProps) {
  const name = KIND_NAME[kind];
  return (
    <section
      className={`${sheet.sheetPaper} ${styles.catalogHomebrewEmpty}`}
      aria-label={emptyTitle(kind)}
    >
      <h2 className={styles.catalogHomebrewEmptyTitle}>{emptyTitle(kind)}</h2>
      {master ? (
        <>
          <p className={styles.catalogHomebrewEmptyText}>Deseja criar?</p>
          <Button tone="ink" disabled={creating} onClick={onCreate}>
            <IconPlus aria-hidden="true" />
            {creating ? "Criando…" : `Criar ${name}`}
          </Button>
          {bookEntries.length > 0 && (
            <div className={styles.catalogHomebrewEmptyBook}>
              <p className={styles.catalogHomebrewEmptyText}>
                ou comece de {withArticle(kind)} do livro
              </p>
              <BookPick
                label={`Começar de ${withArticle(kind)} do livro`}
                entries={bookEntries}
                lineOf={bookLine}
                limit={BOOK_RESULTS}
                onPick={onPick}
              />
            </div>
          )}
        </>
      ) : (
        <p className={styles.catalogHomebrewEmptyText}>
          Quando o mestre criar, aparece aqui e nas gavetas da sua ficha.
        </p>
      )}
    </section>
  );
}
