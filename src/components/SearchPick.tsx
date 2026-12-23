import type { KeyOption } from "match-sorter";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { nextListIndex } from "@/utils/keys";
import { searchBy } from "@/utils/search";
import { ClearSearch } from "./ClearSearch";
import { Choice } from "./PaperControls";
import { SearchField } from "./SearchField";
import { PANEL_MUTED } from "@/components/panelClasses";

const SEARCH_PICK_ROOT =
  "grid gap-2.5 min-w-0 data-columns:gap-4 [&[data-columns]>:first-child]:justify-self-center [&[data-columns]>:first-child]:w-[calc(100%_-_8px)]";

const SEARCH_PICK_LIST = [
  "grid max-h-[min(55dvh,420px)] m-0 p-0 overflow-y-auto overscroll-contain list-none [border-top:1px_solid_var(--line)]",
  "in-data-columns:grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] in-data-columns:gap-3 in-data-columns:max-h-none",
  "in-data-columns:p-1 in-data-columns:overflow-visible in-data-columns:border-t-0",
].join(" ");
const RESULT = [
  "[border-bottom:1px_solid_var(--line)] in-data-columns:grid in-data-columns:border-b-0 in-data-columns:data-open:col-span-full",
  "in-data-columns:data-open:md:grid-cols-[minmax(200px,280px)_minmax(0,1fr)] in-data-columns:data-open:max-md:grid-cols-1",
].join(" ");
const ROW_BASE = [
  "grid gap-[3px] w-full py-2 px-2.5 text-text text-left bg-transparent border-0 cursor-pointer",
  "[&_b]:[font:700_var(--text-control)/1.2_var(--font-sans)] [&_small]:[font:500_var(--text-md)/1.3_var(--font-sans)]",
  "[&_small]:text-muted not-in-data-columns:hover:not-aria-expanded:bg-hover",
  "not-in-data-columns:aria-expanded:not-hover:bg-brand-soft not-in-data-columns:aria-expanded:hover:bg-[#b026ff40]",
  "aria-expanded:shadow-[inset_0_0_0_1px_var(--brand)] focus-visible:[outline:2px_solid_var(--brand)]",
  "not-in-data-columns:focus-visible:outline-offset-[-2px]",
].join(" ");
const COLUMN_ROW = [
  "in-data-columns:content-start in-data-columns:gap-1.5 in-data-columns:min-h-[84px] in-data-columns:py-3.5",
  "in-data-columns:px-4 in-data-columns:border in-data-columns:border-solid",
  "in-data-columns:not-aria-expanded:not-hover:border-line in-data-columns:not-aria-expanded:rounded-md",
  "in-data-columns:not-aria-expanded:not-hover:bg-bg",
  "in-data-columns:not-aria-expanded:not-hover:shadow-[0_2px_6px_var(--color-shade-faint)]",
  "in-data-columns:[transition:translate_var(--duration-state)_var(--ease-out),box-shadow_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)]",
  "in-data-columns:hover:not-aria-expanded:-translate-y-0.5 in-data-columns:hover:not-aria-expanded:bg-[#000]",
  "in-data-columns:hover:not-aria-expanded:border-muted",
  "in-data-columns:hover:not-aria-expanded:shadow-[0_8px_18px_var(--color-shade-faint)] in-data-columns:aria-expanded:bg-bg",
  "in-data-columns:aria-expanded:border-transparent",
  "md:in-data-columns:aria-expanded:rounded-[var(--radius-md)_0_0_var(--radius-md)]",
  "max-md:in-data-columns:aria-expanded:rounded-[var(--radius-md)_var(--radius-md)_0_0]",
  "in-data-columns:focus-visible:outline-offset-2",
].join(" ");
const SEARCH_PICK_ROW = `${ROW_BASE} ${COLUMN_ROW}`;
const SEARCH_PICK_READING = [
  "grid justify-items-start gap-2 p-[10px_10px_12px] bg-bg [&_p]:m-0 [&_p]:[font:500_var(--text-lg)/1.5_var(--font-sans)]",
  "[&_p]:whitespace-pre-line in-data-columns:content-start in-data-columns:gap-3.5 in-data-columns:py-4 in-data-columns:px-5",
  "in-data-columns:border-solid in-data-columns:border-line-strong md:in-data-columns:[border-width:1px_1px_1px_0]",
  "md:in-data-columns:rounded-[0_var(--radius-md)_var(--radius-md)_0] max-md:in-data-columns:[border-width:0_1px_1px]",
  "max-md:in-data-columns:rounded-[0_0_var(--radius-md)_var(--radius-md)]",
].join(" ");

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
    <div className={SEARCH_PICK_ROOT} data-columns={columns || undefined}>
      <SearchField label={label} placeholder={placeholder} value={query} onChange={setQuery} />
      {filter && (
        <Choice
          label={filter.label}
          value={group}
          options={[{ value: EVERY, label: "Todos" }, ...filter.options]}
          onChange={setGroup}
        />
      )}
      {found.length === 0 && (
        <>
          <p className={PANEL_MUTED}>{empty}</p>
          <ClearSearch
            query={query}
            filtered={group !== EVERY}
            onClearQuery={() => setQuery("")}
            onClearFilter={() => setGroup(EVERY)}
          />
        </>
      )}
      <ul ref={listRef} className={SEARCH_PICK_LIST} aria-label="Resultados">
        {found.map((item) => {
          const id = idOf(item);
          const open = id === openId;
          return (
            <li key={id} className={RESULT} data-open={open || undefined}>
              <button
                type="button"
                data-row=""
                className={SEARCH_PICK_ROW}
                aria-expanded={open}
                onKeyDown={moveFocus}
                onClick={() => setOpenId(open ? null : id)}
              >
                <b>{nameOf(item)}</b>
                {detailOf && <small>{detailOf(item)}</small>}
              </button>
              {open && <div className={SEARCH_PICK_READING}>{reading(item)}</div>}
            </li>
          );
        })}
      </ul>
      {footer?.(query.trim())}
    </div>
  );
}
