import type { KeyOption } from "match-sorter";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { nextListIndex } from "@/utils/keys";
import { searchBy } from "@/utils/search";
import { Choice } from "./PaperControls";
import { SearchField } from "./SearchField";
import styles from "@/styles/components.module.scss";

const COLUMN_READING =
  "max-md:border-t-0 max-md:border-l max-md:border-l-line-strong max-md:rounded-[0_0_var(--radius-md)_var(--radius-md)]";
const COLUMN_OPEN_ROW =
  "max-md:grid-cols-1 max-md:[&>button]:rounded-[var(--radius-md)_var(--radius-md)_0_0]";

const EVERY = "todos";

interface SearchPickFilter<T> {
  label: string;
  has: (item: T, value: string) => boolean;
  options: ReadonlyArray<{ value: string; label: string }>;
}

interface SearchPickProps<T> {
  label: string;
  items: readonly T[];
  keys: KeyOption<T>[];
  idOf: (item: T) => string;
  nameOf: (item: T) => string;
  detailOf?: (item: T) => ReactNode;
  reading: (item: T) => ReactNode;
  filter?: SearchPickFilter<T>;
  limit?: number;
  placeholder?: string;
  empty?: string;
  footer?: (query: string) => ReactNode;
  columns?: boolean;
}

export function SearchPick<T>({
  label,
  items,
  keys,
  idOf,
  nameOf,
  detailOf,
  reading,
  filter,
  limit,
  placeholder,
  empty = "Nada com esse nome.",
  footer,
  columns = false,
}: SearchPickProps<T>) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(EVERY);
  const [openId, setOpenId] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const inGroup =
    filter && group !== EVERY ? items.filter((item) => filter.has(item, group)) : items;
  const found = searchBy(inGroup, query, keys).slice(0, limit);

  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>) => {
    const rows = [...(listRef.current?.querySelectorAll<HTMLButtonElement>("[data-row]") ?? [])];
    const current = rows.findIndex((row) => row === document.activeElement);
    const next = nextListIndex(event.key, current, rows.length);
    if (next !== null) {
      event.preventDefault();
      rows[next]?.focus();
    }
  };

  return (
    <div className={styles.searchPickRoot} data-columns={columns || undefined}>
      <SearchField label={label} placeholder={placeholder} value={query} onChange={setQuery} />
      {filter && (
        <Choice
          label={filter.label}
          value={group}
          options={[{ value: EVERY, label: "Todos" }, ...filter.options]}
          onChange={setGroup}
        />
      )}
      {found.length === 0 && <p className={styles.sheetMuted}>{empty}</p>}
      <ul ref={listRef} className={styles.searchPickList} aria-label="Resultados">
        {found.map((item) => {
          const id = idOf(item);
          const open = id === openId;
          return (
            <li key={id} className={open && columns ? COLUMN_OPEN_ROW : undefined}>
              <button
                type="button"
                data-row=""
                className={styles.searchPickRow}
                aria-expanded={open}
                onKeyDown={moveFocus}
                onClick={() => setOpenId(open ? null : id)}
              >
                <b>{nameOf(item)}</b>
                {detailOf && <small>{detailOf(item)}</small>}
              </button>
              {open && (
                <div className={`${styles.searchPickReading} ${columns ? COLUMN_READING : ""}`}>
                  {reading(item)}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {footer?.(query.trim())}
    </div>
  );
}
