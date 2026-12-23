import type { KeyOption } from "match-sorter";
import { useState, type ReactNode } from "react";
import { ClearSearch } from "@/components/ClearSearch";
import { Dialog } from "@/components/Dialog";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { searchBy } from "@/utils/search";
import { EntryList } from "./EntryCard";
import { PANEL_MUTED } from "@/components/panelClasses";

const DRAWER_TOOLS = "grid gap-2.5 pt-3 px-[22px] pb-3.5 border-b border-line";

const DRAWER_COUNT = "m-0 [font:400_var(--text-sm)/1_var(--font-stencil)] text-muted";

const DRAWER_RESULTS = [
  "grid content-start gap-[18px] flex-1 min-h-0 overflow-y-auto overscroll-contain pt-[18px] px-[22px]",
  "pb-[calc(26px+env(safe-area-inset-bottom))] bg-raised",
].join(" ");

const DRAWER_EMPTY = "m-0 max-w-[64ch] [font:500_var(--text-lg)/1.5_var(--font-sans)] text-text";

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
}: Omit<CatalogDrawerProps<T>, "open" | "onOpenChange" | "title">) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(EVERY);
  const inGroup =
    filter && group !== EVERY ? items.filter((item) => filter.of(item) === group) : items;
  const shown = searchBy(inGroup, query, keys);

  return (
    <>
      <div className={DRAWER_TOOLS}>
        <p className={PANEL_MUTED}>{hint}</p>
        <SearchField label="Procurar no catálogo" value={query} onChange={setQuery} />
        {filter && (
          <Choice
            label={filter.label}
            value={group}
            options={[{ value: EVERY, label: "Todos" }, ...filter.options]}
            onChange={setGroup}
          />
        )}
        <p className={DRAWER_COUNT} aria-live="polite">
          {shown.length} de {items.length}
        </p>
      </div>
      <div className={DRAWER_RESULTS}>
        {shown.length === 0 ? (
          <div className="grid gap-2">
            <p className={DRAWER_EMPTY}>
              {query.trim() ? "Nada com esse nome aqui." : "Nada com esse filtro."}
            </p>
            <ClearSearch
              query={query}
              filtered={group !== EVERY}
              onClearQuery={() => setQuery("")}
              onClearFilter={() => setGroup(EVERY)}
            />
          </div>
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
