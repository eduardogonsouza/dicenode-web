import { IconPlus, type Icon } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import type { ReactNode } from "react";
import { BookPick } from "./HomebrewSheetEditor";
import { emptyTitle, KIND_NAME, withArticle } from "@/utils/campaigns/homebrew/newEntry";
import type { CatalogEntry, HomebrewKind } from "@/types/ordem";
import styles from "@/styles/catalog.module.scss";

const BOOK_RESULTS = 8;

interface HomebrewEmptyProps {
  kind: HomebrewKind;
  icon: Icon;
  master: boolean;
  bookEntries: readonly CatalogEntry[];
  bookLine: (entry: CatalogEntry) => ReactNode;
  creating: boolean;
  onCreate: () => void;
  onPick: (entry: CatalogEntry) => void;
}

export function HomebrewEmpty({
  kind,
  icon,
  master,
  bookEntries,
  bookLine,
  creating,
  onCreate,
  onPick,
}: HomebrewEmptyProps) {
  if (!master) {
    return (
      <EmptyState icon={icon} title={emptyTitle(kind)}>
        Quando o mestre criar, aparece aqui e nas gavetas da sua ficha.
      </EmptyState>
    );
  }

  return (
    <div
      className={`${styles.catalogHomebrewEmptyLayout} md:flex-row-reverse md:justify-center md:gap-[clamp(20px,3vw,36px)] md:[&>section]:flex-[0_1_340px] md:[&>section]:min-w-0`}
    >
      <EmptyState
        icon={icon}
        bare
        title={emptyTitle(kind)}
        actions={
          <Button tone="primary" disabled={creating} onClick={onCreate}>
            <IconPlus aria-hidden="true" />
            {creating ? "Criando…" : `Criar ${KIND_NAME[kind]}`}
          </Button>
        }
      >
        Crie do zero ou parta de uma entrada do livro. Os jogadores veem nas gavetas da ficha.
      </EmptyState>
      {bookEntries.length > 0 && (
        <div className={`${styles.catalogHomebrewEmptyBook} md:flex-[0_1_520px] md:w-auto`}>
          <p className={styles.catalogHomebrewEmptyDivider}>
            ou comece de {withArticle(kind)} do livro
          </p>
          <BookPick
            columns
            label={`Começar de ${withArticle(kind)} do livro`}
            entries={bookEntries}
            lineOf={bookLine}
            limit={BOOK_RESULTS}
            onPick={onPick}
          />
        </div>
      )}
    </div>
  );
}
