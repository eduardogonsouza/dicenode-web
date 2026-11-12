import type { KeyOption } from "match-sorter";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router";
import { nextListIndex } from "@/lib/listNavigation";
import { plural } from "@/lib/plural";
import { searchBy } from "@/lib/search";
import { SearchField } from "./SearchField";
import styles from "./components.module.scss";

interface IndexListBase<T> {
  label: string;
  items: readonly T[];
  getKey: (item: T) => string;
  getName: (item: T) => string;
  getMeta?: (item: T) => string | null;
  selectedKey: string | null;
  searchKeys?: KeyOption<T>[];
  searchFrom?: number;
  paper?: boolean;
}

interface LinkMode<T> extends IndexListBase<T> {
  getHref: (item: T) => string;
  onSelect?: never;
}

interface ChoiceMode<T> extends IndexListBase<T> {
  onSelect: (item: T) => void;
  getHref?: never;
}

type IndexListProps<T> = LinkMode<T> | ChoiceMode<T>;

const SELECTED = '[aria-current="page"], [aria-checked="true"]';

export function IndexList<T>(props: IndexListProps<T>) {
  const {
    label,
    items,
    getKey,
    getName,
    getMeta,
    selectedKey,
    searchKeys,
    searchFrom = 0,
    paper,
  } = props;
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLElement>(null);
  const visible = searchBy(items, query, searchKeys ?? [getName]);
  const searchable = items.length > searchFrom;
  const checkedIndex = visible.findIndex((item) => getKey(item) === selectedKey);

  useEffect(() => {
    listRef.current?.querySelector(SELECTED)?.scrollIntoView({ block: "nearest" });
  }, [selectedKey]);

  const entryContent = (item: T) => {
    const meta = getMeta?.(item);
    return (
      <>
        <span className={styles.indexListEntryName}>{getName(item)}</span>
        {meta && <span className={styles.indexListEntryMeta}>{meta}</span>}
      </>
    );
  };

  const moveFocus = (event: KeyboardEvent<HTMLElement>) => {
    const entries = [
      ...(listRef.current?.querySelectorAll<HTMLElement>("[data-index-item]") ?? []),
    ];
    const focused = entries.indexOf(event.currentTarget);
    const next = nextListIndex(event.key, focused, entries.length);
    const target = next === null ? undefined : entries[next];
    const item = next === null ? undefined : visible[next];
    if (!target || item === undefined) {
      return;
    }
    event.preventDefault();
    target.focus();
    props.onSelect?.(item);
  };

  return (
    <div className={styles.indexListIndex} data-paper={paper || undefined}>
      {searchable && (
        <>
          <SearchField
            className={styles.indexListSearch}
            label={`Procurar em ${label.toLowerCase()}`}
            value={query}
            onChange={setQuery}
          />
          <p className={styles.indexListCount} aria-live="polite">
            {plural(visible.length, "item", "itens")}
          </p>
        </>
      )}
      {visible.length === 0 ? (
        <p className={styles.indexListEmpty}>Nada com esse nome.</p>
      ) : props.getHref ? (
        <ul
          ref={(node) => {
            listRef.current = node;
          }}
          className={styles.indexListList}
          aria-label={label}
        >
          {visible.map((item) => (
            <li key={getKey(item)}>
              <Link
                to={props.getHref(item)}
                className={styles.indexListEntry}
                data-index-item
                onKeyDown={moveFocus}
                aria-current={getKey(item) === selectedKey ? "page" : undefined}
              >
                {entryContent(item)}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div
          ref={(node) => {
            listRef.current = node;
          }}
          role="radiogroup"
          aria-label={label}
          className={styles.indexListList}
        >
          {visible.map((item, index) => (
            <button
              key={getKey(item)}
              type="button"
              role="radio"
              className={styles.indexListEntry}
              data-index-item
              onKeyDown={moveFocus}
              aria-checked={index === checkedIndex}
              tabIndex={index === Math.max(checkedIndex, 0) ? 0 : -1}
              onClick={() => props.onSelect(item)}
            >
              {entryContent(item)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
