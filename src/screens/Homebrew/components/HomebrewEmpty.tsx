import { IconPlus, type Icon } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import type { ReactNode } from "react";
import { BookPick } from "./HomebrewSheetEditor";
import { emptyTitle, KIND_NAME, withArticle } from "@/utils/campaigns/homebrew/newEntry";
import type { CatalogEntry, HomebrewKind } from "@/types/ordem";

const CATALOG_HOMEBREW_EMPTY_LAYOUT = [
  "flex flex-col items-center gap-4 p-[clamp(20px,4vw,32px)] text-text bg-surface rounded-lg [box-shadow:var(--shadow-md)]",
  "[&>section]:flex-none [&>section]:py-0 [&>section[data-bare]]:flex-none [&>section[data-bare]]:py-0",
].join(" ");

const CATALOG_HOMEBREW_EMPTY_BOOK = "grid gap-3 w-full min-w-0 text-left";

const CATALOG_HOMEBREW_EMPTY_DIVIDER = [
  "flex items-center gap-3.5 m-0 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted before:[content:''] before:flex-1",
  "before:[border-top:1px_dashed_var(--line)] after:[content:''] after:flex-1 after:[border-top:1px_dashed_var(--line)]",
].join(" ");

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
    <div className={CATALOG_HOMEBREW_EMPTY_LAYOUT}>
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
        Crie do zero ou parta de uma entrada do livro. Os jogadores encontram nas listas da ficha
        deles.
      </EmptyState>
      {bookEntries.length > 0 && (
        <div className={CATALOG_HOMEBREW_EMPTY_BOOK}>
          <p className={CATALOG_HOMEBREW_EMPTY_DIVIDER}>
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
