import type { KeyOption } from "match-sorter";
import { useState, type ReactNode } from "react";
import { Dialog } from "@/components/Dialog";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { searchBy } from "@/lib/search";
import { EntryList } from "./EntryCard";
import styles from "./characters.module.scss";

const EVERY = "todos";

interface DrawerFilter<T> {
  label: string;
  of: (item: T) => string;
  options: ReadonlyArray<{ value: string; label: string }>;
}

interface CatalogDrawerProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  hint: ReactNode;
  items: readonly T[];
  keys: KeyOption<T>[];
  idOf: (item: T) => string;
  render: (item: T) => ReactNode;
  filter?: DrawerFilter<T>;
  footer?: ReactNode;
  missing?: (query: string) => ReactNode;
}

export function CatalogDrawer<T>({ open, onOpenChange, title, ...body }: CatalogDrawerProps<T>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} side>
      <DrawerBody {...body} />
    </Dialog>
  );
}

function DrawerBody<T>({
  hint,
  items,
  keys,
  idOf,
  render,
  filter,
  footer,
  missing,
}: Omit<CatalogDrawerProps<T>, "open" | "onOpenChange" | "title">) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(EVERY);
  const inGroup =
    filter && group !== EVERY ? items.filter((item) => filter.of(item) === group) : items;
  const shown = searchBy(inGroup, query, keys);

  return (
    <>
      <div className={styles.traitsDrawerTools}>
        <p className={styles.traitsDrawerHint}>{hint}</p>
        <SearchField label="Procurar no catálogo" value={query} onChange={setQuery} />
        {filter && (
          <Choice
            label={filter.label}
            value={group}
            options={[{ value: EVERY, label: "Todos" }, ...filter.options]}
            onChange={setGroup}
          />
        )}
        <p className={styles.traitsDrawerCount} aria-live="polite">
          {shown.length} de {items.length}
        </p>
      </div>
      <div className={styles.traitsDrawerResults}>
        {shown.length === 0 ? (
          (query.trim() && missing?.(query.trim())) || (
            <p className={styles.traitsDrawerHint}>Nada com esse nome aqui.</p>
          )
        ) : (
          <EntryList label="Opções do catálogo">
            {shown.map((item) => (
              <li key={idOf(item)}>{render(item)}</li>
            ))}
          </EntryList>
        )}
        {footer}
      </div>
    </>
  );
}
