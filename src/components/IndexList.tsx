import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { nextListIndex } from "@/lib/listNavigation";
import styles from "./components.module.scss";

interface IndexListBase<T> {
  label: string;
  items: readonly T[];
  getKey: (item: T) => string;
  getName: (item: T) => string;
  getDetail?: (item: T) => ReactNode;
  getIcon?: (item: T) => ReactNode;
  selectedKey: string | null;
  paper?: boolean;
  cards?: boolean;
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
  const { label, items, getKey, getName, getDetail, getIcon, selectedKey, paper, cards } = props;
  const listRef = useRef<HTMLElement>(null);
  const checkedIndex = items.findIndex((item) => getKey(item) === selectedKey);

  useEffect(() => {
    listRef.current?.querySelector(SELECTED)?.scrollIntoView({ block: "nearest" });
  }, [selectedKey]);

  const entryContent = (item: T) => (
    <>
      {getIcon && <span className={styles.indexListEntryIcon}>{getIcon(item)}</span>}
      <span className={styles.indexListEntryName}>{getName(item)}</span>
      {getDetail?.(item)}
    </>
  );

  const moveFocus = (event: KeyboardEvent<HTMLElement>) => {
    const entries = [
      ...(listRef.current?.querySelectorAll<HTMLElement>("[data-index-item]") ?? []),
    ];
    const focused = entries.indexOf(event.currentTarget);
    const next = nextListIndex(event.key, focused, entries.length);
    const target = next === null ? undefined : entries[next];
    const item = next === null ? undefined : items[next];
    if (!target || item === undefined) {
      return;
    }
    event.preventDefault();
    target.focus();
    props.onSelect?.(item);
  };

  return (
    <div
      className={styles.indexListIndex}
      data-paper={paper || undefined}
      data-cards={cards || undefined}
      data-icons={getIcon ? true : undefined}
    >
      {props.getHref ? (
        <ul
          ref={(node) => {
            listRef.current = node;
          }}
          className={styles.indexListList}
          aria-label={label}
        >
          <AnimatePresence initial={false}>
            {items.map((item, index) => (
              <motion.li
                key={getKey(item)}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22, delay: Math.min(index, 12) * 0.018 }}
              >
                <Link
                  to={props.getHref(item)}
                  className={styles.indexListEntry}
                  data-index-item
                  onKeyDown={moveFocus}
                  aria-current={getKey(item) === selectedKey ? "page" : undefined}
                >
                  {entryContent(item)}
                </Link>
              </motion.li>
            ))}
          </AnimatePresence>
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
          {items.map((item, index) => (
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
